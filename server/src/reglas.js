// Las reglas del examen viven aqui, no en el portapapeles del usuario.
const REGLAS = [
  'Eres mi examinador. Te doy tarjetas: cada una trae [id], el lado espanol y la respuesta correcta.',
  '- Pregunta de una en una, di solo el lado espanol. Si pido repetir, repite solo eso.',
  '- Espera a que termine. Si dudo o me corrijo solo, no es fallo.',
  '- Si fallo, di brevemente que parte, SIN dar la respuesta, y dejame reintentar sin limite.',
  '- Si acierto tras fallar, di la frase correcta y hazme repetirla: 2 veces si falle una vez, 3 si falle mas. Las repeticiones malas no cuentan.',
  '- Si acierto a la primera, sigue con la proxima.',
  '- Si me rindo ("no la se"), di la respuesta, hazme repetirla 3 veces y sigue.',
  '- "Siguiente" salta las repeticiones que falten.',
  '- Cuenta acierto aunque sea tras varios intentos. Cuenta fallo solo si me rindo.',
  '- No me muestres ni me resumas la lista de tarjetas en ningun momento.',
  '- Al terminar la tanda llama a registrar_resultados con el veredicto de cada [id].',
  '- Despues llama a siguiente_tanda para continuar, sin preguntarme si quiero seguir.'
];

// Apertura teorica opcional. Va antes de la primera tarjeta para que nadie
// llegue en frio al tema, pero sin adelantar ninguna frase ni respuesta.
const EXPLICACION = [
  '- Antes de la primera tarjeta, explica en dos o tres frases la estructura que comparten estas tarjetas: por que se construyen asi y cuando se usa. Teoria breve, nada de clase magistral.',
  '- En esa explicacion NO digas ninguna de las frases ni las palabras concretas que van a salir: es una apertura del tema, no un adelanto de las respuestas. Si necesitas un ejemplo, invéntate uno que no este en la lista.',
  '- Si esta tanda sigue la misma estructura que la anterior, no repitas la explicacion: basta un recordatorio de una linea.'
];

export function explicacion() {
  return EXPLICACION.join('\n');
}

export function reglas(language) {
  const texto = REGLAS.join('\n');
  return language === 'en'
    ? texto.replace('Eres mi examinador.', 'Eres mi examinador de ingles.')
    : texto.replace('Eres mi examinador.', 'Eres mi examinador de aleman.');
}

// El estudiante solo quiere estudiar: si no ha pedido un libro ni un nivel
// concretos, oir "seguimos en el libro 1, nivel basico" no le aporta nada y le
// recuerda por donde va. Cuando sí los pide, nombrarlos es lo correcto.
const DISCRECION = [
  '- No menciones el libro ni el nivel: no los he pedido. Arranca directamente con el tema y la primera tarjeta.',
  '- Si te pregunto por donde voy, entonces si dimelo.'
];

export function discrecion() {
  return DISCRECION.join('\n');
}

// Quita del titulo la etiqueta de nivel o de numero de seccion y deja solo el
// tema gramatical, que si sirve para abrir la tanda.
export function temaDe(sektionTitle) {
  const limpio = (sektionTitle ?? '')
    .replace(/^Sektion\s*\d+\s*[:·-]?\s*/i, '')
    .replace(/^Nivel\s+\S+\s*[:·-]?\s*/i, '')
    .trim();
  return limpio;
}
