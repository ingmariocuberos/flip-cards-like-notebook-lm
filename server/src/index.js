import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

import { cargarCorpus, indexar } from './corpus.js';
import { Store, LIMITE_SEMANAL } from './store.js';
import { reglas, explicacion, discrecion, temaDe } from './reglas.js';
import { Freno } from './freno.js';
import {
  agruparResultados, buscarSektion, estadisticas, idiomaDe, porDondeSigo,
  resumenIdioma, tandaSiguiente, TAMANO_TANDA
} from './estudio.js';

const PUERTO = Number(process.env.PORT ?? 4200);
const HOST = process.env.HOST ?? '127.0.0.1';
const ADMIN = process.env.ADMIN_TOKEN ?? '';
const URI = process.env.MONGODB_URI ?? '';

if (!URI) {
  console.error('[inicio] falta MONGODB_URI; el servicio no arranca sin ella');
  process.exit(1);
}
if (!ADMIN) {
  console.error('[inicio] falta ADMIN_TOKEN; el servicio no arranca sin ella');
  process.exit(1);
}

const libros = cargarCorpus();
const indice = indexar(libros);
const totalTarjetas = libros.reduce(
  (n, libro) => n + libro.sektionen.reduce((m, sektion) => m + sektion.cards.length, 0), 0
);

const store = new Store(URI);
const conexion = await store.conectar();
console.log(`[inicio] ${libros.length} libros, ${totalTarjetas} tarjetas`);
console.log(`[inicio] mongo conectado a la base "${conexion.base}"`);

const CLAVE_SEKTION = 'sektionActual';
const NOMBRES = { de: 'alemán', en: 'inglés' };

function resumenSektion(libro, sektion, status) {
  const stats = estadisticas(status, sektion);
  return `${libro.bookTitle} · ${sektion.sektionTitle} — ${stats.entendidas}/${stats.total} dominadas, ` +
    `${stats.pendientes} sin tocar, ${stats.noEntendidas} falladas.`;
}

// nombrar = el estudiante pidio ese libro o ese nivel, asi que se pueden decir.
// Cuando no los pidio, el titulo ni siquiera viaja en la cabecera: lo que no
// esta escrito no se puede mencionar por descuido. El tema gramatical si va,
// porque sirve para abrir la tanda sin delatar por donde va el estudiante.
function textoTanda(libro, sektion, tarjetas, { conExplicacion = false, nombrar = false } = {}) {
  const tema = temaDe(sektion.sektionTitle);
  const cabecera = nombrar
    ? `TANDA · ${libro.bookTitle} · ${sektion.sektionTitle} · ${tarjetas.length} tarjetas`
    : `TANDA · ${tarjetas.length} tarjetas${tema ? ` · tema: ${tema}` : ''}`;
  return [
    reglas(libro.language),
    ...(nombrar ? [] : [discrecion()]),
    ...(conExplicacion ? [explicacion()] : []),
    '',
    cabecera,
    '',
    ...tarjetas.map((card) => `[${card.promptId}] ${card.front} => ${card.back}`)
  ].join('\n');
}

async function sektionActual(usuario) {
  const guardada = await store.leerSesion(usuario, CLAVE_SEKTION);
  return guardada ? indice.porSektion.get(guardada) ?? null : null;
}

// Recorta la tanda a lo que quede de cupo y avisa cuando se acerca el tope.
async function aplicarCupo(usuario, pedidas) {
  const cupo = await store.cupoDe(usuario);
  if (cupo.limite === null) return { permitidas: pedidas, aviso: '' };

  if (cupo.restantes <= 0) {
    return {
      permitidas: 0,
      aviso: `Has llegado al límite de ${cupo.limite} tarjetas por semana. ` +
        'El cupo se va liberando solo: es una ventana de siete días, así que mañana tendrás de nuevo lo que gastaste hace una semana.'
    };
  }

  const permitidas = Math.min(pedidas, cupo.restantes);
  const tras = cupo.consumidas + permitidas;
  const aviso = tras >= cupo.limite * 0.8
    ? `\n\nAviso: llevas ${tras} de ${cupo.limite} tarjetas esta semana.`
    : '';
  return { permitidas, aviso };
}

function texto(contenido, error = false) {
  return { isError: error || undefined, content: [{ type: 'text', text: contenido }] };
}

// ---------------------------------------------------------------- MCP

function construirMcp(usuario) {
  const servidor = new McpServer(
    { name: 'tarjetas-vaughan', version: '2.0.0' },
    { capabilities: { tools: {} } }
  );

  servidor.registerTool(
    'estudiar',
    {
      title: 'Empezar a estudiar',
      description: 'Empieza o continua el estudio de un idioma sin tener que saber que libro toca. ' +
        'Busca el primer punto sin dominar y sirve directamente la primera tanda. Usa esta herramienta ' +
        'cuando el usuario diga algo como "quiero estudiar ingles" o "vamos con el aleman".',
      inputSchema: {
        idioma: z.string().describe('"ingles" o "aleman"')
      }
    },
    async ({ idioma: dicho }) => {
      const idioma = idiomaDe(dicho);
      if (!idioma) return texto(`No se que idioma es "${dicho}". Di "ingles" o "aleman".`, true);

      const todo = await store.todoDe(usuario);

      // Si hay una sesion abierta en este idioma y aun le quedan tarjetas, se
      // continua por ahi. El "primer hueco sin dominar" solo sirve para quien
      // empieza: a quien ya tiene progreso suelto en libros viejos lo mandaria
      // hacia atras en vez de a donde estaba estudiando.
      let punto = null;
      const abierta = await sektionActual(usuario);
      if (abierta && abierta.libro.language === idioma) {
        const status = todo[abierta.libro.bookId]?.[abierta.sektion.sektionId] ?? {};
        if (abierta.sektion.cards.some((card) => status[card.id] !== 'understood')) {
          punto = { libro: abierta.libro, sektion: abierta.sektion, status };
        }
      }
      punto ??= porDondeSigo(libros, todo, idioma);
      if (!punto) return texto(`Has dominado todas las tarjetas de ${NOMBRES[idioma]}. No queda nada por estudiar.`);

      const { libro, sektion, status } = punto;
      await store.escribirSesion(usuario, CLAVE_SEKTION, `${libro.bookId}|${sektion.sektionId}`);

      const visto = resumenIdioma(libros, todo, idioma);
      const cupo = await aplicarCupo(usuario, TAMANO_TANDA);
      if (cupo.permitidas === 0) return texto(cupo.aviso, true);
      const tarjetas = tandaSiguiente(status, sektion, cupo.permitidas);
      await store.registrarConsumo(usuario, tarjetas.length);
      const conTeoria = await store.quiereExplicacion(usuario);
      const cabecera = visto.entendidas === 0
        ? `Empezamos ${NOMBRES[idioma]} desde el principio.`
        : `Seguimos donde lo dejaste en ${NOMBRES[idioma]}.`;

      return texto(
        `${cabecera}\n\n${textoTanda(libro, sektion, tarjetas, { conExplicacion: conTeoria })}${cupo.aviso}`
      );
    }
  );

  servidor.registerTool(
    'estado_estudio',
    {
      title: 'Estado del estudio',
      description: 'Resume cuanto lleva estudiado el usuario en cada idioma y donde esta ahora.',
      inputSchema: {}
    },
    async () => {
      const todo = await store.todoDe(usuario);
      const lineas = ['de', 'en'].map((idioma) => {
        const r = resumenIdioma(libros, todo, idioma);
        const punto = porDondeSigo(libros, todo, idioma);
        const donde = punto ? `${punto.libro.bookTitle} · ${punto.sektion.sektionTitle}` : 'completado';
        return `${NOMBRES[idioma]}: ${r.entendidas}/${r.total} tarjetas, ${r.librosCompletos}/${r.libros} libros completos. Siguiente: ${donde}.`;
      });
      const actual = await sektionActual(usuario);
      if (actual) {
        const status = await store.estadoDe(usuario, actual.libro.bookId, actual.sektion.sektionId);
        lineas.push(`Sesion abierta en ${resumenSektion(actual.libro, actual.sektion, status)}`);
      }
      const cupo = await store.cupoDe(usuario);
      if (cupo.limite !== null) {
        lineas.push(`Cupo: ${cupo.consumidas} de ${cupo.limite} tarjetas en los ultimos siete dias.`);
      }
      return texto(lineas.join('\n'));
    }
  );

  servidor.registerTool(
    'elegir_sektion',
    {
      title: 'Elegir Sektion',
      description: 'Fija una Sektion concreta. Solo hace falta si el usuario pide un libro determinado; ' +
        'para estudiar sin mas, usa "estudiar".',
      inputSchema: { sektion: z.string().describe('Por ejemplo "Buch 12 Sektion 2" o "ingles libro 3"') }
    },
    async ({ sektion: dicho }) => {
      const encontrado = buscarSektion(libros, dicho);
      if (!encontrado) return texto(`No encuentro "${dicho}". Di el libro y la seccion, por ejemplo "Buch 12 Sektion 1".`, true);
      const { libro, sektion } = encontrado;
      await store.escribirSesion(usuario, CLAVE_SEKTION, `${libro.bookId}|${sektion.sektionId}`);
      const status = await store.estadoDe(usuario, libro.bookId, sektion.sektionId);
      return texto(`Elegida: ${resumenSektion(libro, sektion, status)}`);
    }
  );

  servidor.registerTool(
    'siguiente_tanda',
    {
      title: 'Siguiente tanda',
      description: `Devuelve las siguientes ${TAMANO_TANDA} tarjetas sin dominar, con su respuesta, para examinar al usuario. Las respuestas son para ti: no se las muestres.`,
      inputSchema: {
        sektion: z.string().optional().describe('Opcional: cambia de Sektion antes de servir la tanda'),
        tamano: z.number().int().min(1).max(50).optional().describe(`Cuantas tarjetas, por defecto ${TAMANO_TANDA}`)
      }
    },
    async ({ sektion: dicho, tamano }) => {
      let actual = dicho ? buscarSektion(libros, dicho) : await sektionActual(usuario);
      if (dicho && !actual) return texto(`No encuentro "${dicho}".`, true);
      if (!actual) return texto('No hay nada abierto. Usa "estudiar" con el idioma que quieras.', true);

      const { libro, sektion } = actual;
      await store.escribirSesion(usuario, CLAVE_SEKTION, `${libro.bookId}|${sektion.sektionId}`);
      const status = await store.estadoDe(usuario, libro.bookId, sektion.sektionId);
      const cupo = await aplicarCupo(usuario, tamano ?? TAMANO_TANDA);
      if (cupo.permitidas === 0) return texto(cupo.aviso, true);
      const conTeoria = await store.quiereExplicacion(usuario);
      const tarjetas = tandaSiguiente(status, sektion, cupo.permitidas);

      if (tarjetas.length === 0) {
        const todo = await store.todoDe(usuario);
        const punto = porDondeSigo(libros, todo, libro.language);
        if (!punto) return texto(`${libro.bookTitle} · ${sektion.sektionTitle} completada. No queda nada en ${NOMBRES[libro.language]}.`);
        await store.escribirSesion(usuario, CLAVE_SEKTION, `${punto.libro.bookId}|${punto.sektion.sektionId}`);
        const siguientes = tandaSiguiente(punto.status, punto.sektion, cupo.permitidas);
        await store.registrarConsumo(usuario, siguientes.length);
        const paso = dicho
          ? `${libro.bookTitle} · ${sektion.sektionTitle} completada. Seguimos con ${punto.libro.bookTitle} · ${punto.sektion.sektionTitle}.`
          : 'Seccion completada. Seguimos con la siguiente.';
        return texto(
          `${paso}\n\n` +
          textoTanda(punto.libro, punto.sektion, siguientes, { conExplicacion: conTeoria, nombrar: Boolean(dicho) }) +
          cupo.aviso
        );
      }

      await store.registrarConsumo(usuario, tarjetas.length);
      // Si en esta llamada el estudiante nombro la sektion, se le puede confirmar;
      // si solo esta encadenando tandas, se sigue sin mencionar libro ni nivel.
      return texto(
        textoTanda(libro, sektion, tarjetas, { conExplicacion: conTeoria, nombrar: Boolean(dicho) }) + cupo.aviso
      );
    }
  );

  servidor.registerTool(
    'registrar_resultados',
    {
      title: 'Registrar resultados',
      description: 'Guarda el veredicto de cada tarjeta de la tanda. Llamalo al terminar, antes de pedir la siguiente.',
      inputSchema: {
        resultados: z.array(z.object({
          id: z.string().describe('El [id] de la tarjeta, por ejemplo b12-s1-t001'),
          acierto: z.boolean().describe('true si acerto, false si se rindio')
        })).min(1)
      }
    },
    async ({ resultados }) => {
      const { porSektion, desconocidos } = agruparResultados(
        indice,
        resultados.map(({ id, acierto }) => ({ id, estado: acierto ? 'understood' : 'not_understood' }))
      );

      let aplicadas = 0;
      for (const { encontrado, cambios } of porSektion.values()) {
        aplicadas += await store.marcar(usuario, encontrado.libro.bookId, encontrado.sektion.sektionId, cambios);
      }

      // Aqui el recuento va sin nombrar libro ni nivel: esta llamada ocurre al
      // cerrar cada tanda, sin que el estudiante haya preguntado nada.
      const actual = await sektionActual(usuario);
      let cola = '';
      if (actual) {
        const status = await store.estadoDe(usuario, actual.libro.bookId, actual.sektion.sektionId);
        const stats = estadisticas(status, actual.sektion);
        cola = ` Vas ${stats.entendidas} de ${stats.total} en esta seccion.`;
      }
      const aviso = desconocidos.length ? ` No reconoci estos id: ${desconocidos.join(', ')}.` : '';
      return texto(`Guardadas ${aplicadas} tarjetas.${aviso}${cola}`);
    }
  );

  return servidor;
}

// ---------------------------------------------------------------- HTTP

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '8mb' }));

// La aplicacion se sirve desde otro dominio (Netlify), asi que el navegador
// exige CORS. No se usan cookies: la credencial es el token de la cabecera,
// que CORS no protege, de modo que permitir varios origenes no abre nada.
const ORIGENES = (process.env.ORIGENES ?? '*').split(',').map((o) => o.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origen = req.get('origin');
  if (origen && (ORIGENES.includes('*') || ORIGENES.includes(origen))) {
    res.set('Access-Control-Allow-Origin', origen);
    res.set('Vary', 'Origin');
  } else if (ORIGENES.includes('*')) {
    res.set('Access-Control-Allow-Origin', '*');
  }
  res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.set('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const PUBLICO = join(dirname(fileURLToPath(import.meta.url)), 'publico');

// El panel es una pagina estatica: todo lo que muestra exige el token de
// administracion, que se pide dentro y solo vive mientras la pestana este abierta.
app.get('/admin', (_req, res) => res.sendFile(join(PUBLICO, 'admin.html')));

app.get('/salud', (_req, res) => {
  res.json({ ok: true, libros: libros.length, tarjetas: totalTarjetas, base: conexion.base });
});

function tokenDe(req) {
  const cabecera = req.get('authorization') ?? '';
  if (cabecera.startsWith('Bearer ')) return cabecera.slice(7);
  return req.params.token ?? null;
}

// Comparacion de tiempo constante: con == el tiempo de respuesta delata cuantos
// caracteres iniciales ha acertado quien prueba. A traves de internet medirlo es
// inviable, pero el token de administracion abre todos los accesos y la
// comparacion segura no cuesta nada.
function mismoToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const freno = new Freno();

// Devuelve true si ya ha contestado 429: quien llama debe parar ahi.
function frenado(req, res, formato = 'json') {
  const espera = freno.esperaDe(req.ip);
  if (!espera) return false;
  res.set('Retry-After', String(espera));
  const mensaje = `demasiados intentos fallidos, reintenta en ${espera} s`;
  if (formato === 'mcp') {
    res.status(429).json({ jsonrpc: '2.0', error: { code: -32002, message: mensaje }, id: null });
  } else {
    res.status(429).json({ error: mensaje });
  }
  return true;
}

async function conUsuario(req, res, next) {
  if (frenado(req, res)) return;
  const usuario = await store.resolverToken(tokenDe(req));
  if (!usuario) {
    freno.fallo(req.ip);
    return res.status(401).json({ error: 'token invalido' });
  }
  freno.acierto(req.ip);
  req.usuario = usuario;
  next();
}

function soloAdmin(req, res, next) {
  if (frenado(req, res)) return;
  if (!mismoToken(tokenDe(req) ?? '', ADMIN)) {
    freno.fallo(req.ip);
    return res.status(401).json({ error: 'token de administracion invalido' });
  }
  freno.acierto(req.ip);
  next();
}

// Permite a la aplicacion comprobar el token y saber de quien es.
app.get('/api/yo', conUsuario, (req, res) => res.json({ usuario: req.usuario }));

app.get('/api/progreso', conUsuario, async (req, res) => res.json(await store.exportar(req.usuario)));

app.put('/api/progreso', conUsuario, async (req, res) => {
  try {
    res.json(await store.importar(req.usuario, req.body, { reemplazar: req.query.reemplazar === '1' }));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/estado', conUsuario, async (req, res) => {
  const { bookId, sektionId, cambios } = req.body ?? {};
  if (!bookId || !sektionId || !cambios || typeof cambios !== 'object') {
    return res.status(400).json({ error: 'faltan bookId, sektionId o cambios' });
  }
  res.json({ aplicadas: await store.marcar(req.usuario, bookId, sektionId, cambios) });
});

// Administracion de tokens.
app.get('/admin/usuarios', soloAdmin, async (_req, res) => res.json(await store.listarUsuarios()));

app.post('/admin/usuarios', soloAdmin, async (req, res) => {
  const { usuario, nota, limite } = req.body ?? {};
  if (!usuario) return res.status(400).json({ error: 'falta usuario' });
  try {
    const tope = limite === undefined ? LIMITE_SEMANAL : limite;
    const teoria = req.body?.explicacion === true;
    res.json({ usuario, limite: tope, explicacion: teoria, token: await store.crearUsuario(usuario, nota ?? '', tope, teoria) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/admin/usuarios/:usuario', soloAdmin, async (req, res) => {
  try {
    await store.borrarUsuario(req.params.usuario);
    res.json({ usuario: req.params.usuario, borrado: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/admin/usuarios/:usuario/:accion', soloAdmin, async (req, res) => {
  const { usuario, accion } = req.params;
  try {
    if (accion === 'revocar') { await store.cambiarActivo(usuario, false); return res.json({ usuario, activo: false }); }
    if (accion === 'activar') { await store.cambiarActivo(usuario, true); return res.json({ usuario, activo: true }); }
    if (accion === 'rotar') return res.json({ usuario, token: await store.rotarToken(usuario) });
    if (accion === 'explicacion') {
      const { explicacion } = req.body ?? {};
      await store.fijarExplicacion(usuario, explicacion === true);
      return res.json({ usuario, explicacion: explicacion === true });
    }
    if (accion === 'limite') {
      const { limite } = req.body ?? {};
      if (limite !== null && (!Number.isInteger(limite) || limite < 0)) {
        return res.status(400).json({ error: 'limite debe ser un entero >= 0, o null para ilimitado' });
      }
      await store.fijarLimite(usuario, limite);
      return res.json({ usuario, limite });
    }
    res.status(400).json({ error: 'accion desconocida: revocar, activar, rotar, limite o explicacion' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

async function atenderMcp(req, res) {
  if (frenado(req, res, 'mcp')) return;
  const usuario = await store.resolverToken(tokenDe(req));
  if (!usuario) {
    freno.fallo(req.ip);
    return res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'token invalido' }, id: null });
  }
  freno.acierto(req.ip);
  const servidor = construirMcp(usuario);
  const transporte = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => { transporte.close(); servidor.close(); });
  try {
    await servidor.connect(transporte);
    await transporte.handleRequest(req, res, req.body);
  } catch (error) {
    console.error(`[mcp] ${error.message}`);
    if (!res.headersSent) res.status(500).end();
  }
}

app.post('/mcp', atenderMcp);
app.post('/mcp/:token', atenderMcp);
app.get('/mcp', atenderMcp);
app.get('/mcp/:token', atenderMcp);

app.listen(PUERTO, HOST, () => console.log(`[inicio] escuchando en http://${HOST}:${PUERTO}`));
