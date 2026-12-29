import { useCallback, useEffect, useState } from 'react';
import {
  contarTarjetas, descargarProgreso, fusionar, guardarSesion, leerToken, leerUsuario,
  olvidarSesion, quienSoy, subirProgreso
} from '../utils/servidor.js';
import { createProgressBackup, readProgressEntries, restoreProgressEntries } from '../utils/progressTransfer.js';

export default function ConexionServidor() {
  const [usuario, setUsuario] = useState(() => leerUsuario());
  const [token, setToken] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    // Si el token fue revocado mientras tanto, conviene enterarse al entrar.
    const guardado = leerToken();
    if (!guardado) return;
    quienSoy(guardado)
      .then((nombre) => {
        guardarSesion(guardado, nombre);
        setUsuario(nombre);
      })
      .catch((fallo) => {
        setError(true);
        setAviso(`No se pudo comprobar la conexión: ${fallo.message}`);
      });
  }, []);

  // Fusiona lo de este navegador con lo del servidor y deja a los dos iguales.
  const sincronizar = useCallback(async () => {
    const local = createProgressBackup(window.localStorage);
    const remoto = await descargarProgreso();
    const fusion = fusionar(local.entries, remoto.entries);

    const otras = Object.fromEntries(
      Object.entries(readProgressEntries(window.localStorage)).filter(([clave]) => !clave.endsWith(':status'))
    );
    restoreProgressEntries(window.localStorage, { ...otras, ...fusion });
    await subirProgreso({ ...local, entries: fusion });

    return {
      local: contarTarjetas(local.entries),
      remoto: contarTarjetas(remoto.entries),
      total: contarTarjetas(fusion)
    };
  }, []);

  const conectar = async (event) => {
    event.preventDefault();
    const limpio = token.trim();
    if (!limpio) return;
    setOcupado(true);
    setAviso('');
    try {
      const nombre = await quienSoy(limpio);
      guardarSesion(limpio, nombre);
      setUsuario(nombre);
      setToken('');
      const r = await sincronizar();
      setError(false);
      setAviso(`Conectado como ${nombre}. Este navegador tenía ${r.local} tarjetas y el servidor ${r.remoto}; ahora los dos tienen ${r.total}.`);
    } catch (fallo) {
      olvidarSesion();
      setUsuario(null);
      setError(true);
      setAviso(fallo.message);
    } finally {
      setOcupado(false);
    }
  };

  const sincronizarAhora = async () => {
    setOcupado(true);
    setAviso('');
    try {
      const r = await sincronizar();
      setError(false);
      setAviso(`Sincronizado: ${r.total} tarjetas en este navegador y en el servidor.`);
    } catch (fallo) {
      setError(true);
      setAviso(fallo.message);
    } finally {
      setOcupado(false);
    }
  };

  const desconectar = () => {
    olvidarSesion();
    setUsuario(null);
    setError(false);
    setAviso('Desconectado. El progreso de este navegador no se ha tocado.');
  };

  return (
    <section className="conexion">
      <h2>Conexión con el servidor</h2>

      {usuario ? (
        <>
          <p className="conexion-estado">
            Conectado como <strong>{usuario}</strong>. Tu progreso se guarda también en el servidor,
            así que lo que estudies por voz con Claude aparece aquí y al revés.
          </p>
          <div className="conexion-botones">
            <button type="button" onClick={sincronizarAhora} disabled={ocupado}>
              {ocupado ? 'Sincronizando…' : 'Sincronizar ahora'}
            </button>
            <button type="button" className="secundario" onClick={desconectar} disabled={ocupado}>
              Desconectar
            </button>
          </div>
        </>
      ) : (
        <form className="conexion-form" onSubmit={conectar}>
          <p className="conexion-estado">
            Sin conectar: el progreso solo vive en este navegador. Pega tu token para compartirlo
            con Claude y con tus otros dispositivos.
          </p>
          <label htmlFor="token-servidor">Token de acceso</label>
          <input
            id="token-servidor"
            type="password"
            autoComplete="off"
            spellCheck="false"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Pega aquí tu token"
          />
          <button type="submit" disabled={ocupado || !token.trim()}>
            {ocupado ? 'Comprobando…' : 'Conectar'}
          </button>
        </form>
      )}

      {aviso && <p className={error ? 'conexion-aviso error' : 'conexion-aviso'}>{aviso}</p>}
    </section>
  );
}
