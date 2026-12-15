#!/usr/bin/env python3
"""Genera el audio de los guiones de materiales/guiones/ con las voces alemanas de macOS.

Los guiones de shadowing y listening son texto con indicaciones de montaje, no audio.
Este script los interpreta y produce ficheros .m4a:

  [PAUSA 3 s] / [PAUSA]   -> silencio
  [LENTO] [SUSURRO]       -> velocidad lenta
  [NATURAL] [NORMAL]      -> velocidad natural
  /  y  //                -> pausa corta y larga (convención del propio guion)
  otras marcas            -> pausa breve (efectos de sonido que no tenemos)

Uso:  python3 tools/audio/make-audio.py [--voice Anna] [--dry-run]
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GUIONES = ROOT / 'materiales' / 'guiones'
SALIDA = ROOT / 'materiales' / 'audio'

RATE_LENTO = 95       # el guion pide "85 palabras por minuto" en la primera vuelta
RATE_NATURAL = 160
PAUSA_CORTA = 400     # ms, marca /
PAUSA_LARGA = 900     # ms, marca //
PAUSA_EFECTO = 700    # ms, para [PUERTA], [VIENTO], [TREN]...

LENTAS = {'LENTO', 'SUSURRO', 'VOZ BAJA', 'GANCHO, SUSURRO'}
NATURALES = {'NATURAL', 'NORMAL'}


def limpiar_linea(linea):
    """Quita markdown y etiquetas en negrita que son metadatos en español."""
    linea = linea.strip()
    if not linea or linea.startswith('#'):
        return None
    # **Duración:** 3 minutos. -> metadato, fuera
    if re.match(r'^\*\*(Duración|Voces|Sonidos|Formato)', linea):
        return None
    # **Pregunta:** <alemán> -> nos quedamos con el alemán, tras una pausa larga
    if linea.startswith('**Pregunta:**'):
        return '[PAUSA 2 s] ' + re.sub(r'^\*\*[^*]+:\*\*\s*', '', linea).strip()
    linea = re.sub(r'^\*\*[^*]+:\*\*\s*', '', linea)
    linea = re.sub(r'[*`_]', '', linea)
    return linea.strip() or None


def a_comandos(texto):
    """Convierte un bloque a la sintaxis de `say`, con rate y silencios embebidos."""
    partes = []
    rate = RATE_NATURAL
    solo_una_vez = False

    for trozo in re.split(r'(\[[^\]]*\])', texto):
        if not trozo.strip():
            continue
        marca = re.match(r'^\[([^\]]*)\]$', trozo.strip())
        if marca:
            etiqueta = marca.group(1).strip().upper()
            pausa = re.match(r'^PAUSA(?:\s+(\d+)\s*S)?$', etiqueta)
            if pausa:
                segundos = int(pausa.group(1)) if pausa.group(1) else 2
                partes.append(f'[[slnc {segundos * 1000}]]')
            elif etiqueta in LENTAS:
                rate = RATE_LENTO
                solo_una_vez = True
                partes.append(f'[[rate {rate}]]')
            elif etiqueta in NATURALES:
                rate = RATE_NATURAL
                solo_una_vez = False
                partes.append(f'[[rate {rate}]]')
            else:
                partes.append(f'[[slnc {PAUSA_EFECTO}]]')
            continue

        cuerpo = trozo.replace('//', f' [[slnc {PAUSA_LARGA}]] ')
        cuerpo = re.sub(r'(?<!\[)/(?!\[)', f' [[slnc {PAUSA_CORTA}]] ', cuerpo)
        partes.append(cuerpo)
        if solo_una_vez:
            rate = RATE_NATURAL
            solo_una_vez = False
            partes.append(f'[[rate {rate}]]')

    return ' '.join(partes), rate


def secciones(ruta, patron):
    """Parte un guion en secciones por su encabezado de nivel 2."""
    actual = None
    for linea in ruta.read_text(encoding='utf-8').splitlines():
        cabecera = re.match(patron, linea.strip())
        if cabecera:
            if actual:
                yield actual
            actual = {'num': int(cabecera.group(1)), 'titulo': cabecera.group(2).strip(), 'lineas': []}
        elif actual is not None:
            limpia = limpiar_linea(linea)
            if limpia:
                actual['lineas'].append(limpia)
    if actual:
        yield actual


def sintetizar(texto, destino, voz, dry_run):
    aiff = destino.with_suffix('.aiff')
    if dry_run:
        print(f'   [dry-run] {destino.name}')
        return True
    destino.parent.mkdir(parents=True, exist_ok=True)
    try:
        subprocess.run(['say', '-v', voz, '-o', str(aiff), texto], check=True)
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(aiff), '-c:a', 'aac', '-b:a', '96k', str(destino)],
            check=True
        )
    except subprocess.CalledProcessError as error:
        print(f'   ERROR en {destino.name}: {error}', file=sys.stderr)
        return False
    finally:
        aiff.unlink(missing_ok=True)
    return True


def slug(texto):
    limpio = re.sub(r'[^\w\s-]', '', texto, flags=re.UNICODE).strip().lower()
    return re.sub(r'[\s_]+', '-', limpio)[:48]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--voice', default='Anna', help='voz alemana de macOS (say -v "?")')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()

    hechos = 0

    # --- Shadowing: dos vueltas, lenta y natural, como pide el propio guion ---
    guion = GUIONES / '01-shadowing-estructuras.md'
    if guion.exists():
        print('Shadowing:')
        for seccion in secciones(guion, r'^##\s*Pista\s+(\d+)\s*[—-]\s*(.+)$'):
            crudo = ' '.join(seccion['lineas'])
            cuerpo, _ = a_comandos(crudo)
            if '[LENTO]' in crudo or '[SUSURRO]' in crudo:
                texto = cuerpo
            else:
                texto = f'[[rate {RATE_LENTO}]] {cuerpo} [[slnc 1500]] [[rate {RATE_NATURAL}]] {cuerpo}'
            nombre = f"{seccion['num']:02d}-{slug(seccion['titulo'])}.m4a"
            print(f"   Pista {seccion['num']}: {seccion['titulo']}")
            hechos += sintetizar(texto, SALIDA / 'shadowing' / nombre, args.voice, args.dry_run)

    # --- Listening: una pasada, respetando pausas y efectos ---
    guion = GUIONES / '02-listening-terror.md'
    if guion.exists():
        print('Listening:')
        for seccion in secciones(guion, r'^##\s*Episodio\s+(\d+)\s*[—-]\s*(.+)$'):
            cuerpo, _ = a_comandos(' '.join(seccion['lineas']))
            texto = f'[[rate {RATE_NATURAL}]] {cuerpo}'
            nombre = f"{seccion['num']:02d}-{slug(seccion['titulo'])}.m4a"
            print(f"   Episodio {seccion['num']}: {seccion['titulo']}")
            hechos += sintetizar(texto, SALIDA / 'listening' / nombre, args.voice, args.dry_run)

    print(f'\n{hechos} ficheros en {SALIDA}')


if __name__ == '__main__':
    main()
