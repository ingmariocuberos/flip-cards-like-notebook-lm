// Conexion con el servidor de progreso. El token guardado identifica a la
// persona: es el mismo que se pega en el conector MCP, asi que la aplicacion y
// Claude ven exactamente el mismo progreso.

const BASE = import.meta.env.VITE_SERVIDOR ?? 'https://tarjetas.inzigne.com';
const CLAVE_TOKEN = 'flashcards:servidor:token';
const CLAVE_USUARIO = 'flashcards:servidor:usuario';
const PREFIJO = 'flashcards:';
const ESTADOS = new Set(['understood', 'not_understood']);

export function leerToken() {
  try {
    return window.localStorage.getItem(CLAVE_TOKEN) || null;
  } catch {
    return null;
  }
}

export function leerUsuario() {
  try {
    return window.localStorage.getItem(CLAVE_USUARIO) || null;
  } catch {
    return null;
  }
}

export function guardarSesion(token, usuario) {
  try {
    window.localStorage.setItem(CLAVE_TOKEN, token);
    window.localStorage.setItem(CLAVE_USUARIO, usuario);
  } catch (error) {
    console.warn('[servidor] no se pudo guardar la sesion:', error);
  }
}

export function olvidarSesion() {
  try {
    window.localStorage.removeItem(CLAVE_TOKEN);
    window.localStorage.removeItem(CLAVE_USUARIO);
  } catch (error) {
    console.warn('[servidor] no se pudo borrar la sesion:', error);
  }
}

export function hayConexion() {
  return Boolean(leerToken());
}

async function pedir(ruta, opciones = {}, token = leerToken()) {
  if (!token) throw new Error('No hay ningún token guardado.');
  const respuesta = await fetch(`${BASE}${ruta}`, {
    ...opciones,
    headers: {
      ...(opciones.headers ?? {}),
      Authorization: `Bearer ${token}`,
      ...(opciones.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  if (respuesta.status === 401) throw new Error('El token no es válido o ha sido revocado.');
  if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}.`);
  return respuesta.json();
}

export async function quienSoy(token) {
  const { usuario } = await pedir('/api/yo', {}, token);
  return usuario;
}

export async function descargarProgreso() {
  return pedir('/api/progreso');
}

export async function subirProgreso(copia) {
  return pedir('/api/progreso', { method: 'PUT', body: JSON.stringify(copia) });
}

// Envia unos pocos cambios sin esperar respuesta util. Si falla, se avisa por
// consola y el progreso local no se toca: la proxima sincronizacion lo arregla.
export function empujarEstado(bookId, sektionId, cambios) {
  if (!hayConexion() || !cambios || Object.keys(cambios).length === 0) return;
  pedir('/api/estado', {
    method: 'POST',
    body: JSON.stringify({ bookId, sektionId, cambios })
  }).catch((error) => console.warn('[servidor] no se pudo enviar el cambio:', error.message));
}

// --------------------------------------------------------------- fusion

function aPlano(entries) {
  const salida = {};
  for (const [clave, valor] of Object.entries(entries ?? {})) {
    if (!clave.startsWith(PREFIJO) || !clave.endsWith(':status')) continue;
    const partes = clave.slice(PREFIJO.length).split(':');
    if (partes.length !== 3) continue;
    let status;
    try {
      status = JSON.parse(valor);
    } catch {
      continue;
    }
    if (!status || typeof status !== 'object' || Array.isArray(status)) continue;
    for (const [cardId, estado] of Object.entries(status)) {
      if (ESTADOS.has(estado)) salida[`${partes[0]}:${partes[1]}:${cardId}`] = estado;
    }
  }
  return salida;
}

function aEntries(plano) {
  const porSektion = {};
  for (const [clave, estado] of Object.entries(plano)) {
    const corte = clave.lastIndexOf(':');
    const sektion = clave.slice(0, corte);
    const cardId = clave.slice(corte + 1);
    porSektion[sektion] ??= {};
    porSektion[sektion][cardId] = estado;
  }
  return Object.fromEntries(
    Object.entries(porSektion).map(([sektion, status]) => [
      `${PREFIJO}${sektion}:status`,
      JSON.stringify(status)
    ])
  );
}

// Gana siempre lo mejor de cada lado: una tarjeta dominada en cualquiera de los
// dos sitios queda dominada. Nadie pierde trabajo ya hecho al conectarse.
export function fusionar(entriesA, entriesB) {
  const a = aPlano(entriesA);
  const b = aPlano(entriesB);
  const salida = { ...a };
  for (const [clave, estado] of Object.entries(b)) {
    if (salida[clave] === 'understood') continue;
    if (estado === 'understood' || !salida[clave]) salida[clave] = estado;
  }
  return aEntries(salida);
}

export function contarTarjetas(entries) {
  return Object.keys(aPlano(entries)).length;
}
