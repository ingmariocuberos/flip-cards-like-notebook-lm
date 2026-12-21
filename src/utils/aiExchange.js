export const BATCH_SIZE = 15;

const PREAMBLE = [
  'Eres mi examinador de alemán. Abajo tienes una lista de tarjetas en el formato:',
  '[id] lado en español | lado en alemán',
  '',
  'Reglas:',
  '- Pregúntame de una en una, dándome SOLO el lado español.',
  '- Espera a que termine mi respuesta. Si dudo, me corrijo o digo "espera", no la evalúes todavía.',
  '- Si me equivoco, dime brevemente qué parte fallé (léxico, caso, orden de palabras), SIN darme la respuesta correcta, y déjame intentarlo otra vez.',
  '- Puedo intentarlo todas las veces que quiera. No pases a la siguiente tarjeta hasta que acierte o me rinda.',
  '- Solo si digo que me rindo ("ya no", "definitivamente no", "no la sé"), dime el lado alemán y pasa a la siguiente.',
  '- Si te pido que repitas la frase, repite solo el lado español.',
  '- Cuenta como acertada (✓) si llego a la respuesta correcta, aunque necesite varios intentos. Cuenta como fallada (✗) solo si me rindo.',
  '- No me muestres la lista entera ni me la resumas.',
  '',
  'Cuando terminemos todas, devuélveme SOLO este bloque, sin comentarios alrededor,',
  'para que yo lo copie y lo pegue en mi aplicación:',
  '',
  '### RESULTADO',
  '<id> ✓   (si la acerté)',
  '<id> ✗   (si me rendí)',
  '### FIN'
];

function languagePreamble(language) {
  if (language !== 'en') return PREAMBLE;
  return PREAMBLE.map((line) =>
    line
      .replace('examinador de alemán', 'examinador de inglés')
      .replace('lado en alemán', 'lado en inglés')
      .replace('el lado alemán', 'el lado inglés')
  );
}

// Construye el texto que el usuario pega en la IA.
export function buildDeckPrompt({ cards, bookTitle, sektionTitle, language, batchLabel }) {
  const header = batchLabel
    ? `${bookTitle} · ${sektionTitle}\n${batchLabel} · ${cards.length} tarjetas`
    : `${bookTitle} · ${sektionTitle}\n${cards.length} tarjetas`;

  const body = cards.map((card) => `[${card.id}] ${card.front} | ${card.back}`).join('\n');

  return `${languagePreamble(language).join('\n')}\n\n${header}\n\n${body}\n`;
}

const ACIERTO = new Set(['✓', 'v', 'ok', 'si', 'sí', 'bien', 'correcto', '+', '1', 'y', 'yes']);
const FALLO = new Set(['✗', 'x', 'no', 'mal', 'fallo', 'fallé', 'incorrecto', '-', '0', 'n']);

function veredicto(token) {
  const limpio = token.trim().toLowerCase().replace(/[.,;:]/g, '');
  if (ACIERTO.has(limpio)) return 'understood';
  if (FALLO.has(limpio)) return 'not_understood';
  return null;
}

// Lee lo que devuelve la IA. Tolerante: acepta el bloque con o sin marcadores,
// con corchetes o sin ellos, y varios símbolos para acierto y fallo.
export function parseResults(texto, idsValidos) {
  const conocidos = idsValidos instanceof Set ? idsValidos : new Set(idsValidos ?? []);
  const resultados = {};
  const desconocidos = [];
  let ignoradas = 0;

  const patron = /\[?\s*(s\d+-[a-z]*\d+)\s*\]?\s*[:=–—-]?\s*(\S+)/gi;
  let encontrado;

  while ((encontrado = patron.exec(texto)) !== null) {
    const id = encontrado[1].toLowerCase();
    const estado = veredicto(encontrado[2]);
    if (!estado) {
      ignoradas++;
      continue;
    }
    if (conocidos.size > 0 && !conocidos.has(id)) {
      desconocidos.push(id);
      continue;
    }
    resultados[id] = estado;
  }

  const total = Object.keys(resultados).length;
  return {
    resultados,
    total,
    entendidas: Object.values(resultados).filter((v) => v === 'understood').length,
    noEntendidas: Object.values(resultados).filter((v) => v === 'not_understood').length,
    desconocidos,
    ignoradas
  };
}

export function buildBatches(ids, size = BATCH_SIZE) {
  const lotes = [];
  for (let i = 0; i < ids.length; i += size) lotes.push(ids.slice(i, i + size));
  return lotes;
}
