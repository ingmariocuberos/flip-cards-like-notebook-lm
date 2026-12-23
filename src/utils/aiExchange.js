export const BATCH_SIZE = 15;

const REGLAS = [
  'REGLAS. Eres mi examinador de alemán. Te pasaré tarjetas así: [id] español | alemán',
  '- Pregunta de una en una, solo el lado español. Si pido repetir, repite solo eso.',
  '- Espera a que termine. Si dudo o me corrijo solo, no es fallo.',
  '- Si fallo, di brevemente qué parte, SIN dar la respuesta, y déjame reintentar sin límite.',
  '- Si acierto tras fallar, di la frase correcta y hazme repetirla: 2 veces si fallé una vez, 3 si fallé más. Las repeticiones malas no cuentan.',
  '- Si acierto a la primera, sigue con la próxima.',
  '- Si me rindo ("no la sé"), di la respuesta, hazme repetirla 3 veces y sigue.',
  '- "Siguiente" salta las repeticiones que falten.',
  '- ✓ si acierto, aunque sea tras varios intentos. ✗ solo si me rindo.',
  '- No muestres ni resumas la lista.',
  '- Al terminar, devuelve SOLO esto, con una línea por tarjeta:',
  '### RESULTADO',
  '<id> ✓ o <id> ✗',
  '### FIN',
  'Si este mensaje no trae tarjetas, responde solo "Listo, pásame las tarjetas".'
];

function alIdioma(lineas, language) {
  if (language !== 'en') return lineas;
  return lineas.map((linea) =>
    linea
      .replace('examinador de alemán', 'examinador de inglés')
      .replace('español | alemán', 'español | inglés')
  );
}

// Texto 1: solo las reglas, sin tarjetas. Se pega una vez al empezar la conversación.
export function buildRulesPrompt(language) {
  return `${alIdioma(REGLAS, language).join('\n')}\n`;
}

// Texto 2: solo la tanda actual, sin las reglas.
export function buildCardsPrompt({ cards, sektionTitle, language, batchLabel }) {
  const cabecera = [
    'TARJETAS. Usa las reglas que ya te di y empieza por la primera.',
    sektionTitle,
    batchLabel ? `${batchLabel} · ${cards.length} tarjetas` : `${cards.length} tarjetas`
  ];
  const cuerpo = cards
    .map((card) => `[${card.promptId ?? card.id}] ${card.front} | ${card.back}`)
    .join('\n');
  return `${alIdioma(cabecera, language).join('\n')}\n\n${cuerpo}\n`;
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

  const patron = /\[?\s*((?:b\d+-)?s\d+-[a-z]*\d+)\s*\]?\s*[:=–—-]?\s*(\S+)/gi;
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
