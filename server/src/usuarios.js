import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const FICHERO_USUARIOS = resolve(
  process.env.USERS_FILE ?? join(AQUI, '..', 'data', 'usuarios.json')
);

export function nuevoToken() {
  return randomBytes(32).toString('hex');
}

function normalizar(datos) {
  const lista = Array.isArray(datos?.usuarios) ? datos.usuarios : [];
  return {
    usuarios: lista
      .filter((item) => item && typeof item.usuario === 'string' && typeof item.token === 'string')
      .map((item) => ({
        usuario: item.usuario,
        token: item.token,
        activo: item.activo !== false,
        nota: item.nota ?? '',
        creado: item.creado ?? null
      }))
  };
}

// El registro se relee solo cuando cambia el fichero en disco. Asi se puede
// revocar un token editando el fichero, sin reiniciar el servicio.
export class Usuarios {
  constructor() {
    this.datos = { usuarios: [] };
    this.mtime = 0;
    this.recargarSiCambio();
  }

  recargarSiCambio() {
    let actual;
    try {
      actual = statSync(FICHERO_USUARIOS).mtimeMs;
    } catch {
      return;
    }
    if (actual === this.mtime) return;
    try {
      this.datos = normalizar(JSON.parse(readFileSync(FICHERO_USUARIOS, 'utf8')));
      this.mtime = actual;
      const activos = this.datos.usuarios.filter((item) => item.activo).length;
      console.log(`[usuarios] registro recargado: ${activos} activos de ${this.datos.usuarios.length}`);
    } catch (error) {
      console.warn(`[usuarios] no se pudo leer el registro: ${error.message}`);
    }
  }

  guardar() {
    mkdirSync(dirname(FICHERO_USUARIOS), { recursive: true });
    const temporal = `${FICHERO_USUARIOS}.tmp`;
    writeFileSync(temporal, JSON.stringify(this.datos, null, 2), 'utf8');
    renameSync(temporal, FICHERO_USUARIOS);
    this.mtime = statSync(FICHERO_USUARIOS).mtimeMs;
  }

  // Devuelve el nombre del usuario dueno del token, o null si no vale.
  resolver(token) {
    if (!token) return null;
    this.recargarSiCambio();
    const encontrado = this.datos.usuarios.find((item) => item.token === token);
    if (!encontrado || !encontrado.activo) return null;
    return encontrado.usuario;
  }

  listar() {
    this.recargarSiCambio();
    return this.datos.usuarios.map(({ usuario, activo, nota, creado }) => ({ usuario, activo, nota, creado }));
  }

  crear(usuario, nota = '') {
    this.recargarSiCambio();
    if (this.datos.usuarios.some((item) => item.usuario === usuario)) {
      throw new Error(`El usuario "${usuario}" ya existe.`);
    }
    const token = nuevoToken();
    this.datos.usuarios.push({ usuario, token, activo: true, nota, creado: new Date().toISOString() });
    this.guardar();
    return token;
  }

  cambiarActivo(usuario, activo) {
    this.recargarSiCambio();
    const encontrado = this.datos.usuarios.find((item) => item.usuario === usuario);
    if (!encontrado) throw new Error(`No existe el usuario "${usuario}".`);
    encontrado.activo = activo;
    this.guardar();
  }

  rotar(usuario) {
    this.recargarSiCambio();
    const encontrado = this.datos.usuarios.find((item) => item.usuario === usuario);
    if (!encontrado) throw new Error(`No existe el usuario "${usuario}".`);
    encontrado.token = nuevoToken();
    encontrado.activo = true;
    this.guardar();
    return encontrado.token;
  }
}
