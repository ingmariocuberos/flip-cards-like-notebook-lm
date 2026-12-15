const EQUIVALENTS = [
  [/ß/g, 'ss'],
  [/ä/g, 'ae'],
  [/ö/g, 'oe'],
  [/ü/g, 'ue']
];

// Normaliza para comparar sin castigar lo que no es un error de idioma:
// mayúsculas, puntuación y la escritura alternativa de umlauts (ä = ae, ß = ss),
// que es la que sale de un teclado español.
export function normalizeAnswer(text) {
  let out = String(text ?? '').toLowerCase();
  for (const [pattern, replacement] of EQUIVALENTS) out = out.replace(pattern, replacement);
  return out
    .replace(/[.,!?¡¿;:"'«»()–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitWords(text) {
  const normalized = normalizeAnswer(text);
  return normalized ? normalized.split(' ') : [];
}

// Subsecuencia común más larga, a nivel de palabra.
function longestCommonSubsequence(a, b) {
  const rows = a.length;
  const cols = b.length;
  const table = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0));

  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j]
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return pairs;
}

// Compara lo que escribió el usuario contra la respuesta esperada.
// Devuelve la frase esperada palabra a palabra marcada como acertada o fallada,
// las palabras sobrantes que escribió, y un porcentaje de acierto.
export function compareAnswer(attempt, expected) {
  const attemptWords = splitWords(attempt);
  const expectedWords = splitWords(expected);

  if (expectedWords.length === 0) {
    return { words: [], extra: [], score: 0, exact: false, expectedCount: 0, hitCount: 0 };
  }

  const pairs = longestCommonSubsequence(attemptWords, expectedWords);
  const matchedAttempt = new Set(pairs.map(([i]) => i));
  const matchedExpected = new Set(pairs.map(([, j]) => j));

  const words = expectedWords.map((word, index) => ({
    word,
    hit: matchedExpected.has(index)
  }));
  const extra = attemptWords.filter((_, index) => !matchedAttempt.has(index));
  const hitCount = matchedExpected.size;

  return {
    words,
    extra,
    hitCount,
    expectedCount: expectedWords.length,
    score: Math.round((hitCount / expectedWords.length) * 100),
    exact: hitCount === expectedWords.length && extra.length === 0
  };
}
