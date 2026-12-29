import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const FICHERO = resolve(process.env.PROGRESS_FILE ?? join(AQUI, '..', 'data', 'progress.json'));

const PREFIJO = 'flashcards:';
const FORMATO = 'tarjetas-didacticas-progress';
const VERSION = 1;
const ESTADOS = new Set(['understood', 'not_understood']);

function vacio() {
  return { version: VERSION, actualizado: null, progreso: {}, sesion: {} };
}

function leerDisco() {
  try {
    const datos = JSON.parse(readFileSync(FICHERO, 'utf8'));
    return {
      version: VERSION,
      actualizado: datos.actualizado ?? null,
      progreso: datos.progreso && typeof datos.progreso === 'object' ? datos.progreso : {},
      sesion: datos.sesion && typeof datos.sesion === 'object' ? datos.sesion : {}
    };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`[store] no se pudo leer ${FICHERO}: ${error.message} — se empieza vacio`);
    }
    return vacio();
  }
}

export class Store {
  constructor() {
    this.datos = leerDisco();
    this.pendiente = null;
  }

  // Escritura atomica: fichero temporal y rename, para que un corte de luz no
  // deje el progreso a medias.
  guardar() {
    this.datos.actualizado = new Date().toISOString();
    mkdirSync(dirname(FICHERO), { recursive: true });
    const temporal = `${FICHERO}.tmp`;
    writeFileSync(temporal, JSON.stringify(this.datos, null, 2), 'utf8');
    renameSync(temporal, FICHERO);
  }

  // Varias marcas seguidas se agrupan en una sola escritura.
  guardarPronto() {
    if (this.pendiente) return;
    this.pendiente = setTimeout(() => {
      this.pendiente = null;
      try {
        this.guardar();
      } catch (error) {
        console.error(`[store] fallo al guardar: ${error.message}`);
      }
    }, 300);
    this.pendiente.unref?.();
  }

  estadoDe(bookId, sektionId) {
    return this.datos.progreso[bookId]?.[sektionId] ?? {};
  }

  marcar(bookId, sektionId, cambios) {
    const limpios = Object.entries(cambios).filter(([, valor]) => ESTADOS.has(valor));
    if (limpios.length === 0) return 0;
    this.datos.progreso[bookId] ??= {};
    this.datos.progreso[bookId][sektionId] = {
      ...this.datos.progreso[bookId][sektionId],
      ...Object.fromEntries(limpios)
    };
    this.guardarPronto();
    return limpios.length;
  }

  leerSesion(clave) {
    return this.datos.sesion[clave] ?? null;
  }

  escribirSesion(clave, valor) {
    this.datos.sesion[clave] = valor;
    this.guardarPronto();
  }

  // --- Compatibilidad con el export/import que ya trae la aplicacion ---

  // Devuelve exactamente el formato de createProgressBackup, para que la app
  // pueda restaurarlo con el codigo que ya tiene.
  exportar() {
    const entries = {};
    for (const [bookId, sektionen] of Object.entries(this.datos.progreso)) {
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

  // Lee una copia de la aplicacion. Solo mira las claves ":status"; el resto
  // (orden, indice, filtro) es estado de interfaz y no viaja al servidor.
  importar(copia, { reemplazar = false } = {}) {
    if (copia?.format !== FORMATO || copia.version !== VERSION || !copia.entries ||
        typeof copia.entries !== 'object' || Array.isArray(copia.entries)) {
      throw new Error('Esta copia no tiene el formato de progreso esperado.');
    }

    const nuevo = reemplazar ? {} : structuredClone(this.datos.progreso);
    let tarjetas = 0;
    let sektionen = 0;

    for (const [clave, valor] of Object.entries(copia.entries)) {
      const partes = clave.startsWith(PREFIJO) ? clave.slice(PREFIJO.length).split(':') : [];
      if (partes.length !== 3 || partes[2] !== 'status') continue;
      const [bookId, sektionId] = partes;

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
      if (Object.keys(filtrado).length === 0) continue;

      nuevo[bookId] ??= {};
      nuevo[bookId][sektionId] = { ...nuevo[bookId][sektionId], ...filtrado };
      sektionen++;
      tarjetas += Object.keys(filtrado).length;
    }

    this.datos.progreso = nuevo;
    this.guardar();
    return { sektionen, tarjetas };
  }
}
