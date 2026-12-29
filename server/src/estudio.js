export const TAMANO_TANDA = 15;

export function estadisticas(store, libro, sektion) {
  const status = store.estadoDe(libro.bookId, sektion.sektionId);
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

  const ingles = /(ingl|english)/.test(limpio);
  const numeros = limpio.match(/\d+/g);
  if (!numeros || numeros.length === 0) return null;

  const candidatos = libros.filter((libro) => (libro.language === 'en') === ingles);
  const numeroLibro = Number(numeros[0]);
  const libro = candidatos.find((item) => Number(item.bookId.match(/(\d+)$/)?.[1]) === numeroLibro);
  if (!libro) return null;

  if (numeros.length === 1) return { libro, sektion: libro.sektionen[0] };
  const numeroSektion = Number(numeros[1]);
  const sektion = libro.sektionen.find(
    (item) => Number(item.sektionId.match(/(\d+)$/)?.[1]) === numeroSektion
  );
  return sektion ? { libro, sektion } : { libro, sektion: libro.sektionen[0] };
}

// Las tarjetas ya dominadas no vuelven a salir. Se respeta el orden del libro:
// no hay barajado, porque el usuario estudia la sektion que acaba de ver.
export function tandaSiguiente(store, libro, sektion, tamano = TAMANO_TANDA) {
  const status = store.estadoDe(libro.bookId, sektion.sektionId);
  return sektion.cards.filter((card) => status[card.id] !== 'understood').slice(0, tamano);
}

export function registrar(store, indice, resultados) {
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

  let aplicadas = 0;
  for (const { encontrado, cambios } of porSektion.values()) {
    aplicadas += store.marcar(encontrado.libro.bookId, encontrado.sektion.sektionId, cambios);
  }

  return { aplicadas, desconocidos, sektionen: porSektion.size };
}
