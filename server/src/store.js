import { MongoClient } from 'mongodb';
import { randomBytes } from 'node:crypto';

const ESTADOS = new Set(['understood', 'not_understood']);

// Tarjetas que un token puede recibir en siete dias. La Sektion mas grande del
// material tiene 220 tarjetas y la semana mas cargada del plan ronda las 790,
// asi que este tope no estorba a quien estudia; a quien quisiera vaciar el
// corpus le costaria casi un ano.
export const LIMITE_SEMANAL = 1500;
const VENTANA_MS = 7 * 24 * 60 * 60 * 1000;
const FORMATO = 'tarjetas-didacticas-progress';
const VERSION = 1;
const PREFIJO = 'flashcards:';

export function nuevoToken() {
  return randomBytes(32).toString('hex');
}

export class Store {
  constructor(uri) {
    this.cliente = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    this.db = null;
  }

  async conectar() {
    await this.cliente.connect();
    this.db = this.cliente.db();
    this.progreso = this.db.collection('progreso');
    this.usuarios = this.db.collection('usuarios');
    this.sesiones = this.db.collection('sesiones');
    this.consumo = this.db.collection('consumo');
    // Una tarjeta pertenece a un usuario, un libro y una sektion: ese trio es
    // la clave. El indice unico evita duplicados si dos peticiones compiten.
    await this.progreso.createIndex({ usuario: 1, bookId: 1, sektionId: 1 }, { unique: true });
    await this.usuarios.createIndex({ token: 1 }, { unique: true });
    await this.consumo.createIndex({ usuario: 1, creado: -1 });
    // Mongo borra solo los apuntes viejos: la ventana son siete dias y se
    // guardan ocho, de modo que la coleccion no crece sin fin.
    await this.consumo.createIndex({ creado: 1 }, { expireAfterSeconds: 8 * 24 * 60 * 60 });
    const ping = await this.db.admin().ping();
    return { ok: ping?.ok === 1, base: this.db.databaseName };
  }

  async cerrar() {
    await this.cliente.close();
  }

  // ------------------------------------------------------------ usuarios

  async resolverToken(token) {
    if (!token) return null;
    const encontrado = await this.usuarios.findOne({ token, activo: true });
    return encontrado ? encontrado.usuario : null;
  }

  async listarUsuarios() {
    const lista = await this.usuarios
      .find({}, { projection: { _id: 0, usuario: 1, activo: 1, nota: 1, limite: 1, explicacion: 1, creado: 1 } })
      .sort({ creado: 1 })
      .toArray();
    return Promise.all(lista.map(async (item) => ({
      ...item,
      limite: item.limite === undefined ? LIMITE_SEMANAL : item.limite,
      explicacion: item.explicacion === true,
      consumidas: await this.consumoSemana(item.usuario)
    })));
  }

  // ------------------------------------------------------------ consumo

  // Ventana deslizante de siete dias: no se reinicia los lunes, porque asi
  // nadie puede gastar dos cupos seguidos a caballo del cambio de semana.
  async consumoSemana(usuario) {
    const desde = new Date(Date.now() - VENTANA_MS);
    const [fila] = await this.consumo.aggregate([
      { $match: { usuario, creado: { $gte: desde } } },
      { $group: { _id: null, total: { $sum: '$cantidad' } } }
    ]).toArray();
    return fila?.total ?? 0;
  }

  async registrarConsumo(usuario, cantidad) {
    if (cantidad <= 0) return;
    await this.consumo.insertOne({ usuario, cantidad, creado: new Date() });
  }

  // Devuelve cuantas tarjetas le quedan. null significa sin limite.
  async cupoDe(usuario) {
    const doc = await this.usuarios.findOne({ usuario }, { projection: { limite: 1 } });
    // Ojo: null significa "sin limite" y undefined significa "no configurado".
    // Usar ?? aqui convertiria el ilimitado en el tope por defecto.
    const limite = doc?.limite === undefined ? LIMITE_SEMANAL : doc.limite;
    if (limite === null || limite === 0) return { limite: null, consumidas: 0, restantes: Infinity };
    const consumidas = await this.consumoSemana(usuario);
    return { limite, consumidas, restantes: Math.max(limite - consumidas, 0) };
  }

  // Borra a una persona y todo lo suyo. No hay vuelta atras.
  async borrarUsuario(usuario) {
    const r = await this.usuarios.deleteOne({ usuario });
    if (r.deletedCount === 0) throw new Error(`No existe el usuario "${usuario}".`);
    await this.progreso.deleteMany({ usuario });
    await this.sesiones.deleteMany({ usuario });
    await this.consumo.deleteMany({ usuario });
  }

  // Nadie recibe la apertura teorica salvo que se encienda expresamente.
  async quiereExplicacion(usuario) {
    const doc = await this.usuarios.findOne({ usuario }, { projection: { explicacion: 1 } });
    return doc?.explicacion === true;
  }

  async fijarExplicacion(usuario, explicacion) {
    const r = await this.usuarios.updateOne({ usuario }, { $set: { explicacion } });
    if (r.matchedCount === 0) throw new Error(`No existe el usuario "${usuario}".`);
  }

  async fijarLimite(usuario, limite) {
    const r = await this.usuarios.updateOne({ usuario }, { $set: { limite } });
    if (r.matchedCount === 0) throw new Error(`No existe el usuario "${usuario}".`);
  }

  async crearUsuario(usuario, nota = '', limite = LIMITE_SEMANAL, explicacion = false) {
    const token = nuevoToken();
    try {
      await this.usuarios.insertOne({
        usuario, token, activo: true, nota, limite, explicacion, creado: new Date().toISOString()
      });
    } catch (error) {
      if (error.code === 11000) throw new Error(`El usuario "${usuario}" ya existe.`);
      throw error;
    }
    return token;
  }

  async cambiarActivo(usuario, activo) {
    const r = await this.usuarios.updateOne({ usuario }, { $set: { activo } });
    if (r.matchedCount === 0) throw new Error(`No existe el usuario "${usuario}".`);
  }

  async rotarToken(usuario) {
    const token = nuevoToken();
    const r = await this.usuarios.updateOne({ usuario }, { $set: { token, activo: true } });
    if (r.matchedCount === 0) throw new Error(`No existe el usuario "${usuario}".`);
    return token;
  }

  // ------------------------------------------------------------ progreso

  async estadoDe(usuario, bookId, sektionId) {
    const doc = await this.progreso.findOne({ usuario, bookId, sektionId });
    return doc?.status ?? {};
  }

  // Todo el progreso de una persona. Son pocos kilobytes y hace falta entero
  // para saber por donde continuar.
  async todoDe(usuario) {
    const docs = await this.progreso.find({ usuario }).toArray();
    const salida = {};
    for (const doc of docs) {
      salida[doc.bookId] ??= {};
      salida[doc.bookId][doc.sektionId] = doc.status ?? {};
    }
    return salida;
  }

  async marcar(usuario, bookId, sektionId, cambios) {
    const limpios = Object.entries(cambios).filter(([, valor]) => ESTADOS.has(valor));
    if (limpios.length === 0) return 0;
    // $set por tarjeta: dos tandas simultaneas no se pisan entre si.
    const set = Object.fromEntries(limpios.map(([id, valor]) => [`status.${id}`, valor]));
    await this.progreso.updateOne(
      { usuario, bookId, sektionId },
      { $set: { ...set, actualizado: new Date() } },
      { upsert: true }
    );
    return limpios.length;
  }

  async leerSesion(usuario, clave) {
    const doc = await this.sesiones.findOne({ usuario });
    return doc?.[clave] ?? null;
  }

  async escribirSesion(usuario, clave, valor) {
    await this.sesiones.updateOne({ usuario }, { $set: { [clave]: valor } }, { upsert: true });
  }

  // --------------------------------------------- compatibilidad con la app

  async exportar(usuario) {
    const todo = await this.todoDe(usuario);
    const entries = {};
    for (const [bookId, sektionen] of Object.entries(todo)) {
      for (const [sektionId, status] of Object.entries(sektionen)) {
        if (Object.keys(status).length === 0) continue;
        entries[`${PREFIJO}${bookId}:${sektionId}:status`] = JSON.stringify(status);
      }
    }
    return {
      format: FORMATO,
      version: VERSION,
      exportedAt: new Date().toISOString(),
      entries: Object.fromEntries(Object.entries(entries).sort())
    };
  }

  async importar(usuario, copia, { reemplazar = false } = {}) {
    if (copia?.format !== FORMATO || copia.version !== VERSION || !copia.entries ||
        typeof copia.entries !== 'object' || Array.isArray(copia.entries)) {
      throw new Error('Esta copia no tiene el formato de progreso esperado.');
    }

    const porSektion = [];
    for (const [clave, valor] of Object.entries(copia.entries)) {
      const partes = clave.startsWith(PREFIJO) ? clave.slice(PREFIJO.length).split(':') : [];
      if (partes.length !== 3 || partes[2] !== 'status') continue;

      let status;
      try {
        status = JSON.parse(valor);
      } catch {
        throw new Error(`El dato ${clave} esta danado.`);
      }
      if (!status || typeof status !== 'object' || Array.isArray(status)) continue;

      const filtrado = Object.fromEntries(
        Object.entries(status).filter(([, estado]) => ESTADOS.has(estado))
      );
      if (Object.keys(filtrado).length > 0) {
        porSektion.push({ bookId: partes[0], sektionId: partes[1], status: filtrado });
      }
    }

    if (reemplazar) await this.progreso.deleteMany({ usuario });

    let tarjetas = 0;
    for (const { bookId, sektionId, status } of porSektion) {
      tarjetas += await this.marcar(usuario, bookId, sektionId, status);
    }
    return { sektionen: porSektion.length, tarjetas };
  }
}
