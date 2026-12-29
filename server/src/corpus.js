import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const REQUIRED = ['bookId', 'bookTitle', 'sektionId', 'sektionTitle', 'cards'];

// Por defecto lee el mismo src/data que usa la aplicacion React. En el servidor
// se puede apuntar a otra carpeta con DATA_DIR.
export const DATA_DIR = resolve(process.env.DATA_DIR ?? join(AQUI, '..', '..', 'src', 'data'));

function esSektionValida(ruta, json) {
  for (const clave of REQUIRED) {
    if (json[clave] === undefined) {
      console.warn(`[corpus] ${ruta}: falta "${clave}" — sektion ignorada`);
      return false;
    }
  }
  if (!Array.isArray(json.cards)) {
    console.warn(`[corpus] ${ruta}: "cards" no es un array — sektion ignorada`);
    return false;
  }
  for (const card of json.cards) {
    if (!card.id || card.front === undefined || card.back === undefined) {
      console.warn(`[corpus] ${ruta}: hay tarjetas sin id/front/back — sektion ignorada`);
      return false;
    }
  }
  return true;
}

// Los id se repiten entre libros (s1-t001 existe en casi todos), asi que el
// identificador que sale hacia fuera lleva delante el numero del libro.
export function prefijoLibro(bookId, language) {
  const numero = bookId.match(/(\d+)$/);
  if (!numero) return bookId;
  // "b" para aleman y "e" para ingles: los dos idiomas tienen un libro 12 y sin
  // esta letra los promptId chocarian entre colecciones.
  return `${language === 'en' ? 'e' : 'b'}${numero[1]}`;
}

function ficherosJson(raiz) {
  const salida = [];
  for (const entrada of readdirSync(raiz)) {
    const ruta = join(raiz, entrada);
    if (statSync(ruta).isDirectory()) salida.push(...ficherosJson(ruta));
    else if (entrada.endsWith('.json')) salida.push(ruta);
  }
  return salida;
}

export function cargarCorpus(raiz = DATA_DIR) {
  const librosPorId = new Map();

  for (const ruta of ficherosJson(raiz)) {
    let json;
    try {
      json = JSON.parse(readFileSync(ruta, 'utf8'));
    } catch (error) {
      console.warn(`[corpus] ${ruta}: JSON ilegible — ${error.message}`);
      continue;
    }
    if (!esSektionValida(ruta, json)) continue;

    if (!librosPorId.has(json.bookId)) {
      librosPorId.set(json.bookId, {
        bookId: json.bookId,
        bookTitle: json.bookTitle,
        language: json.language === 'en' ? 'en' : 'de',
        prefijo: prefijoLibro(json.bookId, json.language === 'en' ? 'en' : 'de'),
        sektionen: []
      });
    }

    const libro = librosPorId.get(json.bookId);
    libro.sektionen.push({
      sektionId: json.sektionId,
      sektionTitle: json.sektionTitle,
      order: typeof json.order === 'number' ? json.order : Infinity,
      cards: json.cards.map((card) => ({
        id: card.id,
        front: card.front,
        back: card.back,
        promptId: `${libro.prefijo}-${card.id}`
      }))
    });
  }

  const libros = [...librosPorId.values()].map((libro) => ({
    ...libro,
    sektionen: libro.sektionen.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.sektionId.localeCompare(b.sektionId);
    })
  }));

  libros.sort((a, b) => a.bookTitle.localeCompare(b.bookTitle, 'es', { numeric: true }));
  return libros;
}

// Indice plano para resolver deprisa un promptId o un par libro/sektion.
export function indexar(libros) {
  const porPromptId = new Map();
  const porSektion = new Map();

  for (const libro of libros) {
    for (const sektion of libro.sektionen) {
      porSektion.set(`${libro.bookId}|${sektion.sektionId}`, { libro, sektion });
      for (const card of sektion.cards) {
        porPromptId.set(card.promptId.toLowerCase(), { libro, sektion, card });
      }
    }
  }

  return { porPromptId, porSektion };
}
