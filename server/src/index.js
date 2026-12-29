import express from 'express';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

import { cargarCorpus, indexar } from './corpus.js';
import { Store } from './store.js';
import { reglas } from './reglas.js';
import { buscarSektion, estadisticas, registrar, tandaSiguiente, TAMANO_TANDA } from './estudio.js';

const PUERTO = Number(process.env.PORT ?? 4200);
const HOST = process.env.HOST ?? '127.0.0.1';
const TOKEN = process.env.TOKEN ?? '';

if (!TOKEN) {
  console.error('[inicio] falta la variable TOKEN; el servicio no arranca sin ella');
  process.exit(1);
}

const libros = cargarCorpus();
const indice = indexar(libros);
const store = new Store();
const totalTarjetas = libros.reduce(
  (n, libro) => n + libro.sektionen.reduce((m, sektion) => m + sektion.cards.length, 0), 0
);
console.log(`[inicio] ${libros.length} libros, ${totalTarjetas} tarjetas`);

const CLAVE_SEKTION = 'sektionActual';

function sektionActual() {
  const guardada = store.leerSesion(CLAVE_SEKTION);
  if (!guardada) return null;
  return indice.porSektion.get(guardada) ?? null;
}

function resumen(libro, sektion) {
  const stats = estadisticas(store, libro, sektion);
  return `${libro.bookTitle} · ${sektion.sektionTitle} — ${stats.entendidas}/${stats.total} dominadas, ` +
    `${stats.pendientes} sin tocar, ${stats.noEntendidas} falladas.`;
}

// ---------------------------------------------------------------- MCP

function construirMcp() {
  const servidor = new McpServer(
    { name: 'tarjetas-vaughan', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  servidor.registerTool(
    'estado_estudio',
    {
      title: 'Estado del estudio',
      description: 'Dice en que Sektion esta el estudio ahora mismo y cuanto queda por dominar.',
      inputSchema: {}
    },
    async () => {
      const actual = sektionActual();
      if (!actual) {
        return { content: [{ type: 'text', text: 'No hay ninguna Sektion elegida. Usa elegir_sektion, por ejemplo "Buch 12 Sektion 1".' }] };
      }
      return { content: [{ type: 'text', text: resumen(actual.libro, actual.sektion) }] };
    }
  );

  servidor.registerTool(
    'elegir_sektion',
    {
      title: 'Elegir Sektion',
      description: 'Fija la Sektion que se va a estudiar. Acepta lenguaje natural: "Buch 12 Sektion 2", "libro 12 seccion 2", "ingles 7".',
      inputSchema: { sektion: z.string().describe('Libro y Sektion a estudiar') }
    },
    async ({ sektion: texto }) => {
      const encontrado = buscarSektion(libros, texto);
      if (!encontrado) {
        return { isError: true, content: [{ type: 'text', text: `No encuentro "${texto}". Di el libro y la Sektion, por ejemplo "Buch 12 Sektion 1".` }] };
      }
      const { libro, sektion } = encontrado;
      store.escribirSesion(CLAVE_SEKTION, `${libro.bookId}|${sektion.sektionId}`);
      return { content: [{ type: 'text', text: `Elegida: ${resumen(libro, sektion)}` }] };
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
    async ({ sektion: texto, tamano }) => {
      let actual = texto ? buscarSektion(libros, texto) : sektionActual();
      if (texto && !actual) {
        return { isError: true, content: [{ type: 'text', text: `No encuentro "${texto}".` }] };
      }
      if (!actual) {
        return { isError: true, content: [{ type: 'text', text: 'No hay Sektion elegida. Usa elegir_sektion primero.' }] };
      }
      const { libro, sektion } = actual;
      store.escribirSesion(CLAVE_SEKTION, `${libro.bookId}|${sektion.sektionId}`);

      const tarjetas = tandaSiguiente(store, libro, sektion, tamano ?? TAMANO_TANDA);
      if (tarjetas.length === 0) {
        return { content: [{ type: 'text', text: `${libro.bookTitle} · ${sektion.sektionTitle}: no queda ninguna tarjeta sin dominar. Elige otra Sektion.` }] };
      }

      const lineas = tarjetas.map((card) => `[${card.promptId}] ${card.front} => ${card.back}`);
      const texto_salida = [
        reglas(libro.language),
        '',
        `TANDA · ${libro.bookTitle} · ${sektion.sektionTitle} · ${tarjetas.length} tarjetas`,
        '',
        ...lineas
      ].join('\n');

      return { content: [{ type: 'text', text: texto_salida }] };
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
      const { aplicadas, desconocidos } = registrar(
        store,
        indice,
        resultados.map(({ id, acierto }) => ({ id, estado: acierto ? 'understood' : 'not_understood' }))
      );
      const actual = sektionActual();
      const cola = actual ? ` ${resumen(actual.libro, actual.sektion)}` : '';
      const aviso = desconocidos.length ? ` No reconoci estos id: ${desconocidos.join(', ')}.` : '';
      return { content: [{ type: 'text', text: `Guardadas ${aplicadas} tarjetas.${aviso}${cola}` }] };
    }
  );

  return servidor;
}

// ---------------------------------------------------------------- HTTP

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '8mb' }));

app.get('/salud', (_req, res) => {
  res.json({ ok: true, libros: libros.length, tarjetas: totalTarjetas, actualizado: store.datos.actualizado });
});

function autorizado(req) {
  const cabecera = req.get('authorization') ?? '';
  const porCabecera = cabecera.startsWith('Bearer ') && cabecera.slice(7) === TOKEN;
  const porRuta = req.params.token === TOKEN;
  return porCabecera || porRuta;
}

function exigirToken(req, res, next) {
  if (autorizado(req)) return next();
  res.status(401).json({ error: 'token invalido' });
}

// API para la aplicacion React.
app.get('/api/progreso', exigirToken, (_req, res) => res.json(store.exportar()));

app.put('/api/progreso', exigirToken, (req, res) => {
  try {
    res.json(store.importar(req.body, { reemplazar: req.query.reemplazar === '1' }));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/estado', exigirToken, (req, res) => {
  const { bookId, sektionId, cambios } = req.body ?? {};
  if (!bookId || !sektionId || !cambios || typeof cambios !== 'object') {
    return res.status(400).json({ error: 'faltan bookId, sektionId o cambios' });
  }
  res.json({ aplicadas: store.marcar(bookId, sektionId, cambios) });
});

// Endpoint MCP, sin estado: un servidor y un transporte por peticion.
async function atenderMcp(req, res) {
  if (!autorizado(req)) {
    return res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'token invalido' }, id: null });
  }
  const servidor = construirMcp();
  const transporte = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => {
    transporte.close();
    servidor.close();
  });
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

app.listen(PUERTO, HOST, () => {
  console.log(`[inicio] escuchando en http://${HOST}:${PUERTO}`);
});
