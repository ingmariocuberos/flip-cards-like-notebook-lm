// Freno de intentos fallidos por IP.
//
// Los tokens son de 256 bits aleatorios, asi que adivinar uno es inviable; esto
// no esta para impedir el acierto sino el desgaste: sin freno, cualquiera puede
// lanzar miles de peticiones con tokens inventados y cada una consulta Mongo.
// La caja comparte maquina con otros servicios, de modo que el gasto importa.

const MAX_FALLOS = 20;
const VENTANA_MS = 15 * 60 * 1000;
const BLOQUEO_MS = 15 * 60 * 1000;
const MAX_ENTRADAS = 10000;

export class Freno {
  constructor({ maxFallos = MAX_FALLOS, ventanaMs = VENTANA_MS, bloqueoMs = BLOQUEO_MS } = {}) {
    this.maxFallos = maxFallos;
    this.ventanaMs = ventanaMs;
    this.bloqueoMs = bloqueoMs;
    this.ips = new Map();
  }

  // Segundos que quedan de castigo, o 0 si puede pasar.
  esperaDe(ip, ahora = Date.now()) {
    const registro = this.ips.get(ip);
    if (!registro?.hasta) return 0;
    if (registro.hasta <= ahora) {
      this.ips.delete(ip);
      return 0;
    }
    return Math.ceil((registro.hasta - ahora) / 1000);
  }

  fallo(ip, ahora = Date.now()) {
    this.limpiar(ahora);
    const registro = this.ips.get(ip);
    // Pasada la ventana sin fallar, la cuenta vuelve a empezar de cero.
    if (!registro || ahora - registro.primero > this.ventanaMs) {
      this.ips.set(ip, { primero: ahora, fallos: 1, hasta: 0 });
      return;
    }
    registro.fallos += 1;
    if (registro.fallos >= this.maxFallos) registro.hasta = ahora + this.bloqueoMs;
  }

  // Un acierto borra el historial: quien se equivoco al pegar el token y luego
  // lo pego bien no arrastra penalizacion.
  acierto(ip) {
    this.ips.delete(ip);
  }

  limpiar(ahora = Date.now()) {
    if (this.ips.size < MAX_ENTRADAS) return;
    for (const [ip, registro] of this.ips) {
      const caducado = registro.hasta ? registro.hasta <= ahora : ahora - registro.primero > this.ventanaMs;
      if (caducado) this.ips.delete(ip);
    }
  }
}
