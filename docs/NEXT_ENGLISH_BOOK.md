# Siguientes libros de inglés — prompt de arranque en sesión limpia

Pega esto tal cual en una sesión nueva (después de `/clear`). No hace falta nada más:

> Procesa los siguientes tres libros de inglés pendientes siguiendo `docs/NEXT_ENGLISH_BOOK.md`.

Son **tres libros por sesión**, uno detrás de otro, repitiendo los pasos 1–5 completos
para cada uno (incluido su propio commit y push). Si sólo quieres uno, pide «el siguiente
libro» en singular.

---

## Qué hace el asistente, paso a paso

### 1. Averiguar cuál toca
```bash
ls src/data | grep english | sort -V | tail -1     # último publicado
ls sources/english/*.ocr.txt                        # OCR ya disponible
```
El siguiente es el primer número sin carpeta en `src/data/vaughan-intensive-english-NN`.

### 2. Material
Los PDFs salen de ZIPs de Drive en `~/Downloads`. **Extensión en MAYÚSCULAS**
(`Libro 105.PDF`). Qué ZIP contiene cada tanda:

| Libros | ZIP en `~/Downloads` |
|---|---|
| 101–110 | `drive-download-20261201T182249Z-1-001.zip` |
| **111–121** | **`drive-download-20261201T191614Z-1-001.zip`** (11 PDFs, 583 MiB) |

El de la tanda en curso (111–121) es el segundo. Para comprobar el contenido de
cualquier ZIP sin extraerlo: `unzip -l "$Z"`.

```bash
Z=~/Downloads/drive-download-20261201T191614Z-1-001.zip
unzip -nq "$Z" "Libro NN.PDF" -d sources/english
python3 tools/render-scanned-pdf.py "sources/english/Libro NN.PDF" --scale 3.0
python3 tools/ocr-scanned-pdf.py "sources/english/Libro NN__pngs" --workers 4
```
**OJO con bash**: `"Libro $n__pngs"` se interpreta como la variable `n__pngs` (vacía).
Hay que escribir `"Libro ${n}__pngs"`.

Si el escaneo fuera de pliegos 2-en-1 (no ha pasado del 96 al 110), intercalar
`tools/split-english-spreads.py` antes del OCR.

### 3. Localizar los Focus Points
```bash
awk '/^=== PAGE/{p=$3} /FOCUS POINT/{print p}' 'sources/english/Libro NN.ocr.txt' | sort -u
```
El layout casi siempre es **2–7 y 12–17** (básico), **30–35 y 40–45** (intermedio),
**58–63 y 68–73** (avanzado). Pero **no siempre**: el 103 usa 3–8/13–18 y el 97 usa
4–9/14–18, 31–36/41–46, 60–65/70–75. Verificar siempre.

### 4. Transcribir nivel por nivel
Volcar cada nivel a un temporal y leerlo:
```bash
awk '/^=== PAGE/{p=$3+0; show=(p>=2&&p<=7)||(p>=12&&p<=17)} show' 'sources/english/Libro NN.ocr.txt' > /tmp/nivel1.txt
```
Escribir `tools/english-cards/book-NN.tsv` con 4 columnas: `nivel(1/2/3) ⇥ página PDF ⇥ ES ⇥ EN`.
Son 3 frases por Focus Point, 5 Focus Points por Momento, 6 Momentos por nivel ⇒ **90 por nivel**.

**Reglas de transcripción** (aprendidas en los libros 85–104):
- El libro imprime muchas respuestas con **transcripción fonética** en vez de la palabra
  (`/bilddd/`, `/ekssspléinnn/`, `/sáachesssttt/`). Restituir siempre la palabra real.
- El OCR intercala la columna española y la inglesa línea a línea; en algunas páginas
  viene **invertido** (inglés primero). Comprobar antes de emparejar.
- Corregir erratas reales del OCR, pero **no** el estilo del autor: los nombres deformados
  a propósito («Owak Bama», «James Blonde») se respetan tal cual.
- Si el español y el inglés se contradicen, verificar contra la imagen
  (`sources/english/Libro NN__pngs/0XX.png`) antes de decidir, y documentarlo.
- Prompts españoles repetidos con dos respuestas inglesas distintas: desambiguar el anverso
  con «(con «lend»)» / «(con «borrow»)». Si no hay forma de desambiguar, descartar uno.

### 5. Construir, auditar, publicar
```bash
python3 tools/build-english-cards.py tools/english-cards/book-NN.tsv
python3 tools/audit-english-tsv.py tools/english-cards/book-NN.tsv
npm run build
```
Baremo del auditor sobre los 104 libros ya hechos: **grounded 13–68%** (mediana ~27%),
**on-page pegado a grounded**, **es-leak 0–2**, niveles **90/90/90**.
Un `grounded` bajo no es un defecto: significa que ese libro esconde más respuestas
tras fonética. Lo que sí alarma es on-page desacoplado de grounded o es-leak alto.

Luego añadir la fila en `docs/ENGLISH_BOOKS_PROGRESS.md`, el párrafo en
`docs/ENGLISH_BOOKS_WORKFLOW.md` y:
```bash
git add src/data/vaughan-intensive-english-NN tools/english-cards/book-NN.tsv docs/
git commit -m "Add Vaughan English book NN flashcards by level"
git push origin main
```
**Sin trailer de coautoría.**

### 6. Siguiente libro, o parar
**Tres libros por sesión.** Al terminar un libro, volver al paso 1 con el siguiente
(un commit y un push por libro, nunca los tres juntos). Entre libro y libro no hace
falta releer esta guía ni reconstruir nada: el `.ocr.txt` del libro anterior ya no se
necesita, así que no hay que volver a mirarlo.

Después del tercero, decirle al usuario que haga `/clear` y vuelva a pegar el prompt
de arriba para la siguiente tanda. Si un libro se atasca (OCR malo, pliegos 2-en-1,
layout raro), terminar los que sí salgan, decir cuál ha quedado pendiente y por qué,
y no gastar la sesión peleándose con él.

---

## Coste por libro (medido)
~40k tokens de entrada (el `.ocr.txt`) + ~8k de salida (el TSV) de contenido puro.
Tres libros son unos ~145k de contenido, que caben de sobra en una sesión; lo que
no cabe es la colección entera, así que el `/clear` cada tres libros sigue siendo
necesario.
