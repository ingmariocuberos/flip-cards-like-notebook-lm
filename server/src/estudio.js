export const TAMANO_TANDA = 15;

export function esWords(bookId) {
  return /-words$/.test(bookId);
}

export function idiomaDe(texto) {
  if (!texto) return null;
  const limpio = texto.toLowerCase();
  if (/(ingl|english)/.test(limpio)) return 'en';
  if (/(alem|german|deutsch)/.test(limpio)) return 'de';
  // Sin nombrar el idioma, el vocabulario lo delata: solo el ingles se organiza
  // por niveles, y solo el aleman llama "Sektion" a sus secciones.
  if (/\bnivel\b|\bnivel(es)?\b/.test(limpio)) return 'en';
  if (/\b(buch|sektion)\b/.test(limpio)) return 'de';
  return null;
}

// Nivel pedido de palabra, para la coleccion de ingles, que no numera secciones.
const NIVELES = [
  [/\b(basico|básico|bajo|principiante)\b/, 'nivel-basico'],
  [/\b(intermedio|medio)\b/, 'nivel-intermedio'],
  [/\b(avanzado|alto)\b/, 'nivel-avanzado']
];

export function nivelDe(texto) {
  const limpio = (texto ?? '').toLowerCase();
  for (const [patron, id] of NIVELES) if (patron.test(limpio)) return id;
  return null;
}

export function estadisticas(status, sektion) {
  let entendidas = 0;
  let noEntendidas = 0;
  for (const card of sektion.cards) {
    if (status[card.id] === 'understood') entendidas++;
    else if (status[card.id] === 'not_understood') noEntendidas++;
  }
  return {
    total: sektion.cards.length,
    entendidas,
    noEntendidas,
    pendientes: sektion.cards.length - entendidas - noEntendidas,
    sinDominar: sektion.cards.length - entendidas
  };
}

// Busca una sektion a partir de lo que diga el usuario en voz alta: "buch 12
// sektion 2", "libro 12 seccion 2", "b12 s2" o los identificadores exactos.
export function buscarSektion(libros, texto) {
  if (!texto || !texto.trim()) return null;
  const limpio = texto.toLowerCase().trim();

  for (const libro of libros) {
    for (const sektion of libro.sektionen) {
      if (limpio === `${libro.bookId}|${sektion.sektionId}`.toLowerCase()) return { libro, sektion };
    }
  }

  const idioma = idiomaDe(limpio) ?? 'de';
  const numeros = limpio.match(/\d+/g);
  if (!numeros || numeros.length === 0) return null;

  const candidatos = libros.filter(
    (libro) => libro.language === idioma && !esWords(libro.bookId)
  );
  const numeroLibro = Number(numeros[0]);
  const libro = candidatos.find((item) => Number(item.bookId.match(/(\d+)$/)?.[1]) === numeroLibro);
  if (!libro) return null;

  // "libro 22 nivel intermedio" no trae un segundo numero: el nivel va dicho.
  const nivel = nivelDe(limpio);
  if (nivel) {
    const porNivel = libro.sektionen.find((item) => item.sektionId === nivel);
    if (porNivel) return { libro, sektion: porNivel };
  }

  if (numeros.length === 1) return { libro, sektion: libro.sektionen[0] };
  const numeroSektion = Number(numeros[1]);
  const sektion = libro.sektionen.find(
    (item) => Number(item.sektionId.match(/(\d+)$/)?.[1]) === numeroSektion
  );
  return sektion ? { libro, sektion } : { libro, sektion: libro.sektionen[0] };
}

// Recorre los libros del idioma en orden y devuelve la primera sektion que aun
// tenga tarjetas sin dominar. Es lo que permite decir solo "quiero estudiar
// ingles" sin saber como esta organizado el material.
export function porDondeSigo(libros, todo, idioma, { incluirWords = false } = {}) {
  const candidatos = libros.filter(
    (libro) => libro.language === idioma && (incluirWords || !esWords(libro.bookId))
  );

  for (const libro of candidatos) {
    for (const sektion of libro.sektionen) {
      const status = todo[libro.bookId]?.[sektion.sektionId] ?? {};
      const sinDominar = sektion.cards.some((card) => status[card.id] !== 'understood');
      if (sinDominar) return { libro, sektion, status };
    }
  }
  return null;
}

export function resumenIdioma(libros, todo, idioma, { incluirWords = false } = {}) {
  const candidatos = libros.filter(
    (libro) => libro.language === idioma && (incluirWords || !esWords(libro.bookId))
  );
  let total = 0;
  let entendidas = 0;
  let librosCompletos = 0;

  for (const libro of candidatos) {
    let totalLibro = 0;
    let entendidasLibro = 0;
    for (const sektion of libro.sektionen) {
      const status = todo[libro.bookId]?.[sektion.sektionId] ?? {};
      totalLibro += sektion.cards.length;
      for (const card of sektion.cards) if (status[card.id] === 'understood') entendidasLibro++;
    }
    total += totalLibro;
    entendidas += entendidasLibro;
    if (totalLibro > 0 && totalLibro === entendidasLibro) librosCompletos++;
  }

  return { libros: candidatos.length, librosCompletos, total, entendidas };
}

// Las tarjetas ya dominadas no vuelven a salir. Se respeta el orden del libro.
export function tandaSiguiente(status, sektion, tamano = TAMANO_TANDA) {
  return sektion.cards.filter((card) => status[card.id] !== 'understood').slice(0, tamano);
}

export function agruparResultados(indice, resultados) {
  const porSektion = new Map();
  const desconocidos = [];

  for (const { id, estado } of resultados) {
    const encontrado = indice.porPromptId.get(String(id).toLowerCase().trim());
    if (!encontrado) {
      desconocidos.push(id);
      continue;
    }
    const clave = `${encontrado.libro.bookId}|${encontrado.sektion.sektionId}`;
    if (!porSektion.has(clave)) porSektion.set(clave, { encontrado, cambios: {} });
    porSektion.get(clave).cambios[encontrado.card.id] = estado;
  }

  return { porSektion, desconocidos };
}
