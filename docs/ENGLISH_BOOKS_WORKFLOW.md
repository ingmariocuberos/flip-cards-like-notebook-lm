# Tarjetas de inglés: procedimiento y avance

El estado libro por libro está en [ENGLISH_BOOKS_PROGRESS.md](ENGLISH_BOOKS_PROGRESS.md).

## Fuente y estructura

- Archivos recibidos: `drive-download-20261110T145320Z-1-001.zip` (libros 1–20) y `drive-download-20261111T160431Z-1-001.zip` (libros 21–40 más duplicado del 20).
- Extracción local: `sources/english/`. Estos PDF y el ZIP no se versionan ni se incluyen en Vite.
- Libro 1: *Vaughan Intensive English*, 88 páginas PDF, una lección con tres niveles: básico (páginas PDF 4–31), intermedio (32–59) y avanzado (60–87). La página 88 es la contraportada.
- Cada nivel se publica como un JSON en `src/data/vaughan-intensive-english-01/`. El campo interno `sektionId` sigue siendo necesario para el cargador y para las claves de `localStorage`; en la interfaz se muestra como “Nivel”.
- Identificadores ya asignados: `bookId = vaughan-intensive-english-01`; `sektionId = nivel-basico`, `nivel-intermedio`, `nivel-avanzado`. Los ID de las tarjetas son `s1-001`, `s2-001`, `s3-001`, etc. **No renombrarlos después de publicar**, pues se perdería su progreso.

## Estado del piloto

| Nivel | PDF | JSON | Tarjetas | Estado |
| --- | --- | --- | ---: | --- |
| Básico | 4–31 | `nivel-1.json` | 113 | Redactado y compilado |
| Intermedio | 32–59 | `nivel-2.json` | 119 | Redactado y compilado |
| Avanzado | 60–87 | `nivel-3.json` | 121 | Redactado y compilado |

Las tarjetas reúnen frases de los ejercicios, vocabulario y diálogos. La cara frontal pregunta en español y la posterior da la respuesta en inglés. `sourcePage` apunta al **número de página del PDF**, no al número impreso en la hoja, y se muestra en la aplicación para consultar el libro. Páginas introductorias, pasatiempos gráficos, instrucciones que requieren el audio y páginas de respuestas no generan tarjetas repetidas.

## Repetir el proceso con otro libro

1. Extraer el PDF correspondiente en `sources/english/`.
2. Verificar si tiene texto con `fitz.open(...)[0].get_text()`. Estos PDF son escaneos sin capa de texto.
3. Renderizar: `python3 tools/render-scanned-pdf.py 'sources/english/Libro 02.pdf'`. Requiere PyMuPDF (`fitz`). Los PNG en `__pngs` se ignoran en Git.
4. Ejecutar OCR con Apple Vision: `python3 tools/ocr-scanned-pdf.py 'sources/english/Libro 02__pngs'`. El wrapper compila `tools/ocr-scanned-pages.swift` y reparte las páginas entre cuatro procesos. Requiere macOS con Swift y Vision. La salida OCR se ignora en Git.
5. Inspeccionar visualmente el PDF. El OCR intercala columnas y confunde `I` con `1`, contracciones, nombres y signos; no copiar frases sin verificar. Registrar la página PDF exacta de cada ejemplo.
6. Crear un `bookId` nuevo para el siguiente libro y tres archivos por nivel con los campos `bookId`, `bookTitle`, `language: "en"`, `sektionId`, `sektionTitle`, `order`, `cards`. Cada tarjeta lleva `id`, `front`, `back` y `sourcePage`.
7. Revisar que no haya pares repetidos, que los ID sean estables, que el español sea inequívoco y que el inglés coincida con el ejemplo o la construcción explicada por el libro. Ejecutar `npm run build` y probar selección de idioma, nivel, giro de tarjeta y marcación de progreso.

El libro 1 tiene un generador reproducible en `tools/build-english-book-01.py`; ese archivo conserva el texto revisado, la página y el orden de cada tarjeta. Al modificarlo, volver a ejecutar el script y revisar el JSON generado. Para libros posteriores se puede reutilizar el mismo formato de pares con página.
Desde el libro 2 se utiliza `tools/build-english-cards.py` con un TSV versionado en `tools/english-cards/book-NN.tsv`. Cada fila contiene nivel (`1`, `2` o `3`), página PDF, pregunta en español y respuesta en inglés, separados por tabulaciones. Se ejecuta `python3 tools/build-english-cards.py tools/english-cards/book-NN.tsv`.
Tras publicar un nivel, añadir nuevas tarjetas al final de su lista: el generador asigna ID según el orden y mover filas cambiaría las claves de progreso existentes.

## Integración en la aplicación

- `language: "en"` separa los libros ingleses en la biblioteca. Los JSON alemanes no se modifican y se consideran `de` si no tienen ese campo.
- La ruta visible para cada nivel es `/buch/:bookId/nivel/:sektionId`; usa el mismo `CardDeck` y las mismas valoraciones `understood` y `not_understood`.
- El repaso rápido usa claves independientes: alemán conserva `flashcards:review:v1`; inglés usa `flashcards:review:v1:en`.
- Pomodoro puede seleccionar las tarjetas del libro inglés y llama “Nivel” al selector. La exportación de progreso incluye ambas lenguas porque copia todas las claves `flashcards:`.

## Ajuste del libro 21

En el libro 21 los niveles intermedio y avanzado comienzan dos páginas PDF más tarde: los ejercicios seleccionados están en 34–39 y 44–49 para intermedio, y 62–67 y 72–77 para avanzado. Verificar los encabezados de cada PDF antes de aplicar rangos fijos de OCR.

## Ajuste del libro 24

El libro 24 tiene ejercicios básicos en las páginas PDF 4–9 y 14–19. El nivel intermedio empieza en la página PDF 31: hay ejercicios en 31–36 y 41–46; la 47 es un repaso ilustrado. El nivel avanzado empieza en la página PDF 59: los ejercicios están en 59–64 y 69–74; la 75 también es un repaso ilustrado. El OCR de las 48 páginas de ejercicios está en `sources/english/Libro 24.ocr.txt`, ignorado por Git. Se seleccionaron 4–19, 31–46 y 59–74 en una sola ejecución para evitar sobrescribir OCR previo.

## Correcciones de coherencia del libro 26

El OCR de los ejercicios está en `sources/english/Libro 26.ocr.txt` (páginas 4–19, 32–47 y 60–75). En la página PDF 17 la frase española dice «café» y la respuesta inglesa dice `tea`; la tarjeta usa «té» en el frente. En la página PDF 61 la frase española dice que alguien *se habría presentado* mientras que la respuesta inglesa dice `wouldn't have turned up`; la tarjeta añade «no» al frente. En la página PDF 71 la frase española menciona «varicela» y la respuesta inglesa `measles`; la tarjeta usa «sarampión». Estos ajustes mantienen la correspondencia entre ambas caras sin cambiar el inglés impreso.

## Libros desde el 32: escaneos de pliegos

El PDF del libro 32 tiene 50 páginas apaisadas, cada una con dos páginas impresas lado a lado. El OCR de la página completa intercala las columnas de ambas mitades y no es una base fiable para redactar tarjetas. Tras renderizar el PDF, dividir los pliegos con `python3 tools/split-english-spreads.py 'sources/english/Libro 32__pngs' 6 44` y ejecutar `python3 tools/ocr-scanned-pdf.py 'sources/english/Libro 32__halves'`. Las imágenes `__halves` y el OCR resultante se ignoran en Git. La mitad izquierda del pliego PDF `p` se etiqueta `2p-1` y la derecha `2p` en el OCR; **`sourcePage` de las tarjetas debe seguir siendo la página PDF `p`**, que es la que puede abrir la aplicación.

En el libro 32, los ejercicios con Focus Points están en las mitades OCR 11–26 (PDF 6–13, básico), 39–54 (PDF 20–27, intermedio) y 65–80 (PDF 33–40, avanzado). Las páginas entre estas bandas contienen vocabulario, pasatiempos, diálogos y resúmenes. No asumir la misma distribución en los libros 33–40 sin comprobar sus encabezados.

El libro 33 tiene 51 pliegos PDF (102 páginas impresas). Se renderizó completo, se separó con `python3 tools/split-english-spreads.py 'sources/english/Libro 33__pngs' 1 51` y su OCR local está en `sources/english/Libro 33__halves.ocr.txt`. Los ejercicios con Focus Points están en las mitades 11–26 (PDF 6–13, básico), 39–54 (PDF 20–27, intermedio) y 67–82 (PDF 34–41, avanzado). El avanzado empieza un pliego más tarde que en el libro 32.

En el libro 33 se transcribieron 90 tarjetas por nivel. Se normalizaron los horarios `14:00pm` y `22:30pm` de la página PDF 12 a `2pm` y `10:30pm`. En la página PDF 39, la cara española de «Podemos hacer borrón y cuenta nueva...» se ajustó a «Te dejaré hacer borrón y cuenta nueva...» para corresponder a `I'll let you...`. En la página PDF 25 se completó `incorrectly` en «You've added these figures incorrectly» para que el inglés exprese «has sumado mal».

El libro 34 tiene 46 pliegos PDF (92 páginas impresas). Se renderizó completo, se separó con `python3 tools/split-english-spreads.py 'sources/english/Libro 34__pngs' 1 46` y el OCR local está en `sources/english/Libro 34__halves.ocr.txt`. Sus páginas con Focus Points son las mitades 11–14, 19–24 (básico; PDF 6–7 y 10–12), 37–42, 47–52 (intermedio; PDF 19–21 y 24–26), y 65–70, 75–80 (avanzado; PDF 33–35 y 38–40). Hay cinco Momentos con Focus Points en básico y seis en intermedio y avanzado. Las páginas intercaladas incluyen otros formatos; no inventar frases para igualar la cantidad de tarjetas entre niveles.

En el libro 34 se transcribieron 75 / 90 / 90 tarjetas. En la página PDF 11 se cambió el orden de los brazos en la pregunta española para corresponder a la respuesta inglesa. En la página PDF 40 se ajustó «te daremos la carta de despido» a «recibirás la carta de despido» para respetar la voz pasiva `you'll be given`.

El libro 35 tiene 47 pliegos PDF. Se renderizaron y separaron en 94 mitades; el OCR local está en `sources/english/Libro 35__halves.ocr.txt`. Los Focus Points están en las mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), y 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 91 tarjetas. En la página PDF 21 se hizo explícito «él» en el frente de `He shouldn't have started going out with her` para evitar ambigüedad.

El libro 36 tiene 47 pliegos PDF. Se renderizaron y separaron en 94 mitades; el OCR local está en `sources/english/Libro 36__halves.ocr.txt`. Los Focus Points están en las mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), y 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 87 tarjetas. La página PDF 40 del avanzado presenta 12 ejemplos, de ahí las tres tarjetas menos. En la página PDF 7 se ajustaron sujetos y días del frente para que coincidan con las respuestas inglesas; en la PDF 13 se añadió el aparato al frente de cada pregunta genérica «¿Por qué no funciona?» para que sea autónoma.

El libro 37 tiene 47 pliegos PDF. Se renderizaron y separaron en 94 mitades; el OCR local está en `sources/english/Libro 37__halves.ocr.txt`. Los Focus Points están en las mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), y 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 90 tarjetas. Se corrigieron errores evidentes del OCR en nombres, contracciones y palabras inglesas como `found` en la página PDF 26. En la página PDF 12, los pares de diálogo se agruparon en tarjetas completas para conservar el contexto de las respuestas.

El libro 38 tiene 87 páginas individuales, sin pliegos dobles. El OCR local está en `sources/english/Libro 38.ocr.txt`. Los Focus Points están en las páginas PDF 6–11 y 16–21 (básico), 34–39 y 44–49 (intermedio), y 62–67 y 72–77 (avanzado). Se transcribieron 90 / 90 / 90 tarjetas. Se corrigieron errores evidentes de OCR en `Does`, contracciones y algunas palabras partidas; en las tarjetas de diálogos se conservó el contexto en una sola pregunta.

El libro 39 tiene 46 pliegos PDF. Se renderizaron y separaron en 92 mitades; el OCR local está en `sources/english/Libro 39__halves.ocr.txt`. Los Focus Points están en las mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), y 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 / 90 / 90 tarjetas. Se completaron contracciones y palabras partidas por OCR. En la página PDF 40 la respuesta inglesa de `mistrial` quedó ausente del OCR y se reconstruyó a partir de la frase española y el Focus Point; conviene cotejarla visualmente en futuras auditorías.

El libro 40 tiene 47 pliegos PDF. Se renderizaron y separaron en 94 mitades; el OCR local está en `sources/english/Libro 40__halves.ocr.txt`. Los Focus Points están en las mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), y 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 90 tarjetas. Se reconstruyeron contracciones y palabras partidas por OCR y se conservaron diálogos completos cuando una respuesta aislada sería ambigua. La frase `mistrial` del libro 39, página PDF 40, se verificó visualmente en la imagen de la mitad 79; la tarjeta coincide con la impresión.

El libro 41 procede de `drive-download-20261119T202355Z-1-001.zip` y tiene 46 pliegos PDF. Se separaron en 92 mitades y se ejecutó OCR en `sources/english/Libro 41__halves.ocr.txt`. Los Focus Points están en las mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), y 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 / 90 / 90 tarjetas. Se corrigieron discrepancias del original: semáforo rojo a verde (PDF 6), transbordo en Court Square (PDF 12), moneda de cinco libras (PDF 24); se ajustó `a great deal of changes` a `a lot of changes` (PDF 19). En PDF 40 se conservó la unidad inglesa de tres stones en ambas caras.

Auditoría del piloto con Terra (libro 41): se revirtió la modificación injustificada de 17 peniques a 4,65 libras en PDF 24. No se conoce el precio de la compra, por lo que no puede calcularse el cambio debido a partir del billete entregado. Se corrigió `parking metre` a `parking meter`. Para próximos libros: cotejar visualmente cada corrección de contenido, completar frases truncadas usando la imagen y no inferir datos ausentes. La compilación verifica estructura, pero no la exactitud lingüística.

El libro 42 tiene 47 pliegos PDF, separados en 94 mitades; OCR local en `sources/english/Libro 42__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se ajustaron discrepancias entre las columnas en PDF 6 y 11 para reflejar la frase inglesa; en PDF 34 se conserva la frase intencionalmente incorrecta del letrero, que es el objeto del ejemplo.

El libro 43 tiene 47 pliegos, separados en 94 mitades; OCR local en `sources/english/Libro 43__halves.ocr.txt`. Sus Focus Points están en mitades 11–16 y 21–24 (PDF 6–8 y 11–12, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 75 / 90 / 90 tarjetas; básico contiene cinco Momentos. En PDF 25 se ajustó el frente a «segunda» para coincidir con la respuesta inglesa.

El libro 44 tiene 47 pliegos PDF, divididos en 94 mitades; OCR local en `sources/english/Libro 44__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. En PDF 27 se añadieron indicaciones a dos frentes idénticos para distinguir las construcciones practicadas; en PDF 26 se formuló el inglés del plazo de dos semanas de forma natural.

El libro 45 tiene 47 pliegos PDF, divididos en 94 mitades; OCR local en `sources/english/Libro 45__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se ajustaron algunos frentes cuando diferían de la respuesta inglesa en PDF 25 y 26.

El libro 46 tiene 48 pliegos PDF, divididos en 96 mitades; OCR local en `sources/english/Libro 46__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. En PDF 22 se ajustó «tu vaso» a «mi vaso» para corresponder a la respuesta inglesa y se distinguieron dos frentes repetidos.

El libro 47 tiene 47 pliegos PDF y OCR local en `sources/english/Libro 47__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. En PDF 34 se ajustó el frente de la puerta entreabierta para reflejar el sujeto inglés.

El libro 48 tiene 48 pliegos PDF y OCR local en `sources/english/Libro 48__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se distinguieron frentes duplicados en PDF 8, 12 y 36; se alinearon algunos frentes con la respuesta inglesa (PDF 8, 25, 35 y 39) y se corrigieron erratas inglesas evidentes en PDF 27 y 39.

El libro 49 tiene 47 pliegos PDF y OCR local en `sources/english/Libro 49__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se distinguieron variantes del móvil en PDF 8 y se ajustaron algunos frentes a sus respuestas inglesas en PDF 35, 36 y 39.

El libro 50 tiene 47 pliegos PDF y OCR local en `sources/english/Libro 50__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se alinearon frentes con la respuesta inglesa en PDF 7, 21, 34 y 36; se corrigió la concordancia inglesa de flowers/need en PDF 41.

El libro 51 tiene 47 pliegos PDF y OCR local en `sources/english/Libro 51__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se distinguieron variantes de traducción en PDF 26, se alinearon algunos frentes con el inglés en PDF 6 y 36 y se corrigieron erratas inglesas evidentes.

El libro 52 tiene 47 pliegos PDF y OCR local selectivo en `sources/english/Libro 52__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 89 / 90 / 90 tarjetas; en el básico se agruparon intercambios de pregunta y respuesta. En PDF 40 se corrigió la concordancia de la profesora y se identificaron variantes en PDF 8.

El libro 53 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 53__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se distinguieron variantes en PDF 25 y 26, se alinearon frentes con el inglés en PDF 13, 22 y 40, y se corrigieron erratas inglesas evidentes.

El libro 54 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 54__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se alinearon algunos frentes y se corrigieron erratas inglesas en PDF 13, 20, 22, 27, 35 y 41.

El libro 55 tiene 48 pliegos PDF y OCR selectivo consolidado en `sources/english/Libro 55__halves.ocr.txt`. A diferencia de los anteriores, los Focus Points están desplazados dos mitades: 13–18 y 23–28 (PDF 7–9 y 12–14, básico), 41–46 y 51–56 (PDF 21–23 y 26–28, intermedio), 69–74 y 79–84 (PDF 35–37 y 40–42, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas evidentes y discrepancias entre columnas.

El libro 56 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 56__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel; se alinearon frentes con las respuestas inglesas y se corrigieron erratas evidentes.

El libro 57 tiene 48 pliegos PDF y OCR selectivo en `sources/english/Libro 57__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel. Se diferenciaron variantes de un mismo frente y se corrigieron erratas y discrepancias evidentes.


El libro 58 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 58__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel; se corrigieron erratas evidentes y se alinearon traducciones discrepantes.


El libro 59 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 59__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel; se alinearon traducciones y corrigieron erratas, incluyendo «half-hour drive».


El libro 60 tiene 44 pliegos PDF y OCR selectivo en `sources/english/Libro 60__halves.ocr.txt`. Tiene cuatro bloques Focus Points por nivel: mitades 9–10, 15–20 (PDF 5 y 8–10, básico), 37–38, 43–48 (PDF 19 y 22–24, intermedio), 65–66, 71–76 (PDF 33 y 36–38, avanzado). Se transcribieron 60 tarjetas por nivel y se corrigieron erratas y discrepancias evidentes.


El libro 61 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 61__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel; se corrigieron erratas y se distinguieron variantes.


El libro 62 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 62__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel; se corrigieron erratas y discrepancias y se distinguieron variantes.


El libro 63 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 63__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 64 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 64__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 65 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 65__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel; el bloque PDF 25 tiene encabezados OCR alterados y el de PDF 40 presenta los puntos en orden inverso. Se corrigieron erratas y discrepancias.


El libro 66 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 66__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–24 (PDF 6–8 y 11–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). El básico tiene cinco bloques; se transcribieron 75 / 90 / 90 tarjetas y se corrigieron erratas y discrepancias.


El libro 67 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 67__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 68 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 68__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 69 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 69__halves.ocr.txt`. Focus Points: mitades 11–16 y 19–24 (PDF 6–8 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 70 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 70__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas; se aclaró que un bug informático es un fallo y no necesariamente un virus.


El libro 71 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 71__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 87 tarjetas; el quinto Focus Point del PDF 34 repite por error las tres frases del segundo, por lo que se omitió la repetición. Se corrigieron erratas y discrepancias.


El libro 72 tiene 48 pliegos PDF y OCR selectivo en `sources/english/Libro 72__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 51–56 (PDF 20–22 y 26–28, intermedio), 69–74 y 79–84 (PDF 35–37 y 40–42, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 73 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 73__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 88 / 90 / 90 tarjetas; dos frases idénticas del básico se repiten en ejercicios de pronunciación y se incluyen una sola vez. Se corrigieron erratas y discrepancias.


El libro 74 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 74__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 / 90 / 91 tarjetas; el primer punto del PDF 35 contiene cuatro ejemplos. Se corrigieron erratas y discrepancias.


El libro 75 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 75__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 76 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 76__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias entre columnas.


El libro 77 tiene 45 pliegos PDF y OCR selectivo en `sources/english/Libro 77__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 78 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 78__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 / 105 / 90 tarjetas; el intermedio incluye variantes británicas y estadounidenses. Se corrigieron erratas y discrepancias.


El libro 79 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 79__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 80 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 80__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 81 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 81__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 82 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 82__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 83 tiene 46 pliegos PDF y OCR selectivo en `sources/english/Libro 83__halves.ocr.txt`. Focus Points: mitades 9–14 y 19–24 (PDF 5–7 y 10–12, básico), 37–42 y 47–52 (PDF 19–21 y 24–26, intermedio), 65–70 y 75–80 (PDF 33–35 y 38–40, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 84 tiene 47 pliegos PDF y OCR selectivo en `sources/english/Libro 84__halves.ocr.txt`. Focus Points: mitades 11–16 y 21–26 (PDF 6–8 y 11–13, básico), 39–44 y 49–54 (PDF 20–22 y 25–27, intermedio), 67–72 y 77–82 (PDF 34–36 y 39–41, avanzado). Se transcribieron 91 / 90 / 90 tarjetas; el bloque de repaso básico incluye cuatro ejemplos. Se corrigieron erratas y discrepancias.


El libro 85 tiene 82 páginas PDF individuales, no pliegos: no se deben dividir las imágenes. Se aplicó OCR directamente a `sources/english/Libro 85__pngs` y se guardó en `sources/english/Libro 85.ocr.txt`. Focus Points: páginas PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 86 tiene 43 pliegos PDF; se dividieron y reconocieron todas las mitades en `sources/english/Libro 86__halves.ocr.txt`. Focus Points: mitades 5–10 y 15–20 (PDF 3–5 y 8–10, básico), 33–38 y 43–48 (PDF 17–19 y 22–24, intermedio), 61–66 y 71–76 (PDF 31–33 y 36–38, avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 87 tiene 85 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 87.ocr.txt`, sin dividirlas. Focus Points: PDF 4–9 y 14–19 (básico), 32–37 y 42–47 (intermedio), 59–64 y 69–74 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 88 tiene 85 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 88.ocr.txt`, sin dividirlas. Focus Points: PDF 4–9 y 14–19 (básico), 32–37 y 42–47 (intermedio), 60–65 y 70–75 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 89 tiene 85 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 89.ocr.txt`, sin dividirlas. Focus Points: PDF 4–9 y 14–19 (básico), 32–37 y 42–47 (intermedio), 60–65 y 70–75 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 90 tiene 84 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 90.ocr.txt`, sin dividirlas. Focus Points: PDF 4–9 y 14–19 (básico), 32–37 y 42–47 (intermedio), 60–65 y 70–75 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 91 tiene 84 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 91.ocr.txt`, sin dividirlas. Focus Points: PDF 4–9 y 14–19 (básico), 32–37 y 42–47 (intermedio), 60–65 y 70–75 (avanzado). Se transcribieron 90 / 120 / 90 tarjetas; el intermedio incluye las tres variantes deal with / handle / manage de cada ejemplo de las páginas 40–41 impresas (PDF 36–37). Se corrigieron erratas y discrepancias.


El libro 92 tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 92.ocr.txt`, sin dividirlas. Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 93 tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 93.ocr.txt`, sin dividirlas. Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 94 tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 94.ocr.txt`, sin dividirlas. Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). Se transcribieron 90 tarjetas por nivel y se corrigieron erratas y discrepancias.


El libro 95 tiene 83 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 95.ocr.txt`, sin dividirlas. Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–72 (avanzado). El nivel avanzado rinde 78 tarjetas en lugar de 90 porque su último Focus Point cierra en la página 72. Construido con `python3 tools/build-english-cards.py tools/english-cards/book-95.tsv` y verificado con `python3 tools/audit-english-tsv.py` (28,3% grounded, on-page coincidente, 0 filtraciones de español).


El libro 96 (`Libro 96.PDF`, extensión en mayúsculas) tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 96.ocr.txt`, sin dividirlas. Verbo estrella: "to become" (más "to turn into", "to get" + adjetivo y "to grow" + adjetivo). Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). Correcciones aplicadas: el libro imprime algunas respuestas con transcripción fonética en lugar de la palabra (`/bittta/`→bitter, `/kuaittt/`→quite, `/fólou/`→follow) y se restituyó la palabra; una errata del OCR emparejaba «¿Cómo se hizo rica?» con «How did he become rich?» y se corrigió a «she». El nivel básico rinde 88 tarjetas porque la p12 repite literalmente una frase de la p12 anterior y la p7 repite un prompt español con otra estructura inglesa (tarjeta ambigua, descartada); el avanzado rinde 91 porque un Focus Point de la p68 trae cuatro frases en lugar de tres.


El libro 97 tiene 84 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 97.ocr.txt`, sin dividirlas. Verbos estrella: "to travel" y "to pack". Focus Points: PDF 4–9 y 14–18 (básico), 31–36 y 41–46 (intermedio), 60–65 y 70–75 (avanzado) — ojo, el layout NO es el habitual 2–7/12–17. El nivel básico rinde 81 tarjetas porque el Momento de la p16 sólo trae dos Focus Points y el de la p6–7 cierra con un Focus Point 6 puramente explicativo. Correcciones aplicadas: se restituyeron las transcripciones fonéticas que el libro imprime en lugar de la palabra (`/pácttt/`→packed, `/abrooddd/`→abroad, `/éee trávvvel/`→air travel, `/báadllettt/`→budget); en la p8 los pares vienen invertidos (inglés primero); y en la p18 el libro contradice su propio prompt («clase Turista» → «Business class»), verificado contra la imagen y corregido a «Economy class».


El libro 98 tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 98.ocr.txt`, sin dividirlas. Verbo estrella: "to meet" (conocer, quedar, confluir y «cumplir con»). Focus Points: PDF 3–8 y 13–18 (básico), 30–35 y 40–45 (intermedio), 57–62 y 67–72 (avanzado). 90 tarjetas por nivel. Nota de criterio: el libro usa nombres deformados a propósito («Owak Bama», «M'n'm», «James Blonde») y se respetan tal cual, porque no son erratas del OCR sino juegos del autor; sólo se corrigen las discrepancias reales entre el prompt español y la respuesta inglesa.


El libro 99 tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 99.ocr.txt`, sin dividirlas. Verbos estrella: "to borrow" y "to lend". Focus Points: PDF 3–8 y 13–18 (básico), 30–35 y 40–45 (intermedio), 56–61 y 66–71 (avanzado). 90 tarjetas por nivel. Este libro abusa de las transcripciones fonéticas en la columna inglesa (`/bórouddd/`→borrowed, `/lénnnttt/`→lent, `/loonnnmoua/`→lawnmower, `/détttasss/`→debtors, `/bórouasss/`→borrowers, `/rúuzlesss/`→ruthless) y se restituyó la palabra en todas; por eso el `grounded` del auditor baja al 13%, el mínimo del corpus, sin que indique un problema de calidad. Como el libro contrasta a propósito el mismo prompt español con "borrow" y con "lend", ese par se desambiguó añadiendo «(con «borrow»)» / «(con «lend»)» al anverso en lugar de descartar una de las dos tarjetas.


El libro 100 cierra la colección. Tiene 82 páginas PDF individuales; se reconocieron directamente en `sources/english/Libro 100.ocr.txt`, sin dividirlas. Verbo estrella: "to decide". Focus Points: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). 90 tarjetas por nivel. Para este libro hubo que ampliar `tools/build-english-cards.py` y `tools/audit-english-tsv.py` de `book-NN.tsv` a `book-NNN.tsv`, porque el número pasa a tres dígitos. En el nivel básico el libro repite el mismo prompt («No me importa, decide tú») con dos estructuras distintas, así que se desambiguó con «(con «I don't care»)» y «(con «I'm not bothered»)». Correcciones: se restituyeron las transcripciones fonéticas (`/disssáididdd/`→decided, `/crúushol/`→crucial, `/iunánamaasss/`→unanimous) y se completaron dos frases que el OCR cortó en la p69.


El libro 101 abre la tanda 101–110 (ZIP `drive-download-20261201T182249Z-1-001.zip` en `~/Downloads`, 10 PDFs, todos con extensión en MAYÚSCULAS y de páginas individuales). Tiene 82 páginas; se reconocieron directamente en `sources/english/Libro 101.ocr.txt`, sin dividirlas. Verbo estrella: "to fight". Focus Points en el layout habitual: PDF 2–7 y 12–17 (básico), 30–35 y 40–45 (intermedio), 58–63 y 68–73 (avanzado). 90 tarjetas por nivel. Correcciones: el OCR traía «fought again the regime» en la p43 (debía ser «against») y varias transcripciones fonéticas restituidas (`/fóottt/`→fought, `/fáittt/`→fight). OJO al relanzar el OCR por lotes en bash: `"Libro $n__pngs"` se interpreta como la variable `n__pngs` (vacía) y el script falla con «No PNG pages found»; hay que escribir `"Libro ${n}__pngs"`.


El libro 102 tiene 83 páginas individuales; `sources/english/Libro 102.ocr.txt`, sin dividir. Verbo estrella: "to build". Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). 90 tarjetas por nivel. Correcciones de OCR: «catedral»→cathedral (p6 y p13) y «They'll never built trust»→build (p69); transcripciones fonéticas restituidas (`/bilddd/`→build, `/bilttt/`→built, `/caziidral/`→cathedral, `/ssstéidiammm/`→stadium).


El libro 103 tiene 82 páginas individuales; `sources/english/Libro 103.ocr.txt`, sin dividir. Verbo estrella: "to explain". Focus Points en el layout habitual. 90 tarjetas por nivel. Correcciones de OCR: «We aren't finished the project»→«We haven't finished» (p15), «Fran has already it explain everything»→«has already explained» (p33), «Des the decision require explanation?»→«Does the decision require an explanation?» (p17); transcripciones fonéticas restituidas (`/ekssspléinnn/`→explain, `/ekssspléinddd/`→explained, `/máadelddd/`→muddled, `/vvvéiggg/`→vague).


El libro 104 tiene 82 páginas individuales; `sources/english/Libro 104.ocr.txt`, sin dividir. Verbo estrella: "to suggest". Focus Points en el layout habitual. 90 tarjetas por nivel. Correcciones: «Des anyone have»→Does (p13), «Des evidence suggest»→Does (p17); en la p69 el libro descuadra el pronombre («él cooperará» / «they'll cooperate») y se alineó el español a «ellos».


El libro 105 tiene 82 páginas individuales; `sources/english/Libro 105.ocr.txt`, sin dividir. Verbos estrella: "to hire", "to employ" y "to recruit" (más "to fire"/"to sack"/"to let go" y, en avanzado, "to make redundant", "to lay off", "to be head-hunted"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). 90 tarjetas por nivel. Auditor: grounded 27.8%, on-page 27.8%, es-leak 0.

Correcciones de OCR: «profesional»→professional (p7, tres frases), «Let's a hire a boat»→«Let's hire a boat» (p13), «for one week. or two weeks?»→«for one week or two weeks?» (p12), «the work force»→«the workforce» (p35), «a tew more members»→«a few more members» (p69), «help me out with recruit a freelance copywriter»→«...with recruiting...» (p69), «four week's notice»→«four weeks' notice» (p63), «If we don't' give»→«If we don't give» (p73).

Desajustes español/inglés resueltos alineando el español al inglés (que es la cara-respuesta): p7 «Necesitamos contratar a un profesor...» → «Queremos...» (EN «We want to recruit»); p13 «¿Dónde puedo encontrar un esmoquin?» → «¿Dónde puedo alquilar...?» (EN «Where can I hire»); p32 «como camarero» → «como camarera» (EN «as a waitress»); p40 «¿por qué deberíamos contratarte entonces?» → «¿por qué debería...?» (EN «why I should hire you»); p41 «háblame de tus habilidades» → «de tus fortalezas» (EN «your strengths»); p69 «Esos hombres siempre están intentando» → «Ese hombre siempre está intentando» (EN «That guy's always trying»).

Desambiguación: la p34 repite el prompt español «El personal no está contento con los cambios» en los Focus Points 1 y 2 con dos respuestas distintas («Staff aren't happy...» vs «The staff isn't happy...»), así que el anverso lleva «(con «staff aren't»)» y «(con «the staff isn't»)».


El libro 106 tiene 82 páginas individuales; `sources/english/Libro 106.ocr.txt`, sin dividir. Verbos estrella: "to worry" y "to concern" (más "to be anxious", "to take it easy"/"to chill out"/"to calm down" y, en avanzado, "to worry oneself sick", "to be worried to death", "carefree"/"happy-go-lucky"/"laid-back"/"blasé", "to play on one's mind", "to weigh heavy on one's mind", "to snap at someone"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). 90 tarjetas por nivel. Auditor: grounded 19.6%, on-page 18.5%, es-leak 0.

Correcciones de OCR: en el nivel avanzado el OCR convierte sistemáticamente la «o» en «e» («I den't», «te hear», «happens te him», «end up deing», «den't be se blasê», «childheed», «nait»), todas restituidas; «or naciona concern»→«of national concern» (p69), «t68 laid-back»→«too laid-back» (p61), «it's hot so much»→«It's not so much» (p61), «wedding or hot»→«wedding or not» (p61), «It's not your conern»→«concern» (p62), «concernine»→«concerning» (p42), «engagaement»→«engagement» (p44), «I theught that twe in ten»→«I thought that two in ten» (p45), «erroresa»→«company» (p12), «попСУ»→«money» (p32), «Thanks a million... condolences on...» mantenido con «on» como en el original.

Desajustes español/inglés resueltos alineando el español al inglés: p3 «Te preocupas mucho, Mark. ¡Relájate!» → «Te preocupas demasiado...» (EN «You worry too much»).

Desambiguación: el Momento «¡Examen final!» del básico (p16–17) repite tres prompts del Momento «About» (p4) con «concerned» en vez de «worried» («Estoy preocupado por mi amigo Dave», «Todo el mundo está preocupado por el medioambiente estos días», «Dave está preocupado por mí»), así que esos anversos llevan «(con «concerned»)». Igual con «¿Por qué están preocupados tus padres por ti?» (p5 vs p16).


El libro 107 tiene 83 páginas individuales; `sources/english/Libro 107.ocr.txt`, sin dividir. Verbo estrella: "to mix" (con "to mix up", "to get mixed up", "a mix"/"a mixture"/"a blend"/"a combination", los verbos de cocina "to stir"/"to stir in"/"to beat"/"to whip"/"to whisk", los adjetivos "mixed feelings"/"mixed messages"/"mixed reaction"/"mixed school"/"a mixed bag", las expresiones "to mix business with pleasure"/"to mix and match"/"pick'n'mix"/"to mix it up", y en avanzado los sinónimos "to fuse"/"to meld"/"to merge"/"to cross"/"to mingle" y "to baffle"/"to bewilder"/"to puzzle"/"to be perplexed"/"to muddle up"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 18.5%, on-page 18.2%, es-leak 0.

Balance 90/90/95: el Momento «Reported Speech» del avanzado (p58–59) no imprime tres frases por Focus Point, sino pares de diálogo (estilo directo + su versión referida). Cada línea bilingüe se ha convertido en su propia tarjeta —ambas están impresas en el libro y ambas funcionan como ejercicio—, lo que da 22 tarjetas en ese Momento en vez de 15. Al mismo tiempo, el Focus Point 5 de la p63 es un «Repaso» que reimprime dos prompts ya usados (p62 FP1 y p63 FP3), descartados por duplicados; el tercero se conserva porque el español difiere («vamos a ponernos las pilas un poco» frente a «vamos a variar las cosas un poco»).

Correcciones de OCR: el libro imprime varias respuestas con transcripción fonética en vez de la palabra, restituidas siempre («The cook /miksssttt/...»→«mixed», p30). Además «ana piano»→«and piano» (p5), «goesn't siow down»→«doesn't slow down» (p13), «She get's mixed up»→«She gets mixed up» (p13), «frutos SECOS»→«frutos secos» (p17), «tomatoe puree»→«tomato puree» (p30), «government s latest»→«government's latest» (p43), «se habrían cruzada»→«cruzado» (p71), «mas tarde lo capte»→«más tarde lo capté» (p72), «cuidad»→«ciudad» (p69), «respecto a el mismo»→«respecto al mismo» (p43), y «Jake said there'd a diverse mix»→«there'd be a diverse mix» (p59, falta el verbo en el original impreso/OCR).

Desajustes español/inglés resueltos alineando el español al inglés: p15 «¿Durante cuánto tiempo debo mezclar los garbanzos...» → «debemos» (EN «do we have to mix»), y lo mismo con «¿Durante cuánto tiempo tengo que mezclar el chocolate y el azúcar?» → «tenemos que» (EN «do we have to mix»). En p61 el español decía «pegan sus zapatos con su bolso» pero el inglés enumera «her shoes match her scarf and her handbag», así que el anverso recoge «su bufanda y su bolso».

El libro 108 tiene 82 páginas individuales; `sources/english/Libro 108.ocr.txt`, sin dividir. Verbo estrella: "to serve" (desde «serve that customer»/«serve breakfast» y el sustantivo "service" en básico, pasando por los oficios "waiter"/"bartender"/"bus-boy"/"to wait tables", "serve" + preposiciones (on/in/around/up), "to serve as" (secretary, president, an example, a reminder, the basis), las estructuras españolas con 'servir' que NO usan "to serve" en inglés ("to help us to", "to be for + gerundio", "not suitable for", "not meant to be"), los sentidos de "a service" (bus/train service, revisión de taller, oficio religioso, out of order, the service militar), hasta el avanzado con "to serve time/life/a life sentence", "parole", "to be found guilty/innocent", "to serve a/its/the/no purpose", "whatsoever", "it serves me right (for not having...)", "if memory serves me right", "let that be a lesson to", "it's no use", "it'll do", "help yourself", "if it's any consolation", "you've been served"/"to get served"/"to serve a summons"/"jury service", y las expresiones "first come, first served", "dinner is served", "revenge is a dish best served cold", "at your service" y "to pay lip service to"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 18.1%, on-page 18.1%, es-leak 0, niveles 90/90/90.

Correcciones de OCR en el 108: «ustomers»→«customers» y «Excuse me, mam»→«ma'am» (p2–3), «Helen's been a water»→«a waiter» (p30), «If he get's done»→«If he gets done» (p59), «armas nucleas»→«nucleares» (p73), «lave inglesa»→«llave inglesa» (p61, 69), y los tres ejemplos de p16 FP2 donde el OCR parte «El puede servir»→«Él puede servir». En el FP5 de p33 el inglés de la tercera columna aparecía truncado («during the salle») y se ha restituido «during the game» por paralelismo con el FP3. En p59 FP4 el tercer ejemplo español omitía el plazo que sí imprime el inglés («after 16 years»), añadido al anverso.

Desajustes español/inglés resueltos alineando el español al inglés: p62 FP2 «Te lo mereces por no haber llamado antes» → «Nos lo merecemos...» (EN «It serves us right»).

El libro 109 tiene 82 páginas individuales; `sources/english/Libro 109.ocr.txt`, sin dividir. Verbos estrella: "to jump", "to skip" y "to hop" juntos (en básico los imperativos "jump over/off/up and down", las tres formas de 'colarse' "skip/jump the queue" y "cut in line", "skipping (rope)"/"hopping around"/"on one leg", el comparativo "higher/further than", "to skip class" con la tercera persona del presente, y "jump in/into" con "at the deep/shallow end"; en intermedio los pasados "jumped/skipped/hopped", "jump over" vs. "jump something", "hop in/out/on/off" para el transporte, "to skip the meeting/breakfast/the chapter/a turn/it", el vocabulario económico "a huge jump in"/"a serious drop in"/"has jumped"/"has leapt"/"have fallen sharply", y "I jumped"/"made someone jump"/"jumpy"/"make someone jumpy"; en avanzado las nueve expresiones "jump at the chance", "jump the gun", "jump on the bandwagon", "jump for joy", "jump to conclusions", los deportes "hopscotch"/"jump rope"/"high jump"/"triple jump"/"bungee y tandem jump", "to jump at/up at someone", "to jump out of your skin", "to be/get jumped", "to jump out at someone", los sinónimos de 'saltarse las clases' "to cut class"/"to play hooky"/"to skive off"/"to play truant" más "to skip bail", "to skip the track"/"the track is skipping"/"my heart skipped a beat", y los sinónimos "to leap"/"to lunge"/"to pounce"/"to bound"/"to dive"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 25.9%, on-page 25.6%, es-leak 0, niveles 90/90/90.

Correcciones de OCR en el 109: «Can you give me lift»→«give me a lift» (p34), «I need a lift to Mark's house» con «Ineed»→«I need» (p34, 40), «Ha habido una serio descenso»→«un serio descenso» (p42), «probamente»→«probablemente» (p68), «Why you would want to sit»→«Why would you want to sit» (p63), «neighbours driveway»→«neighbours' driveway» (p60), «less experience swimmers»→«less experienced swimmers» (p73), «Salte cuando la escuché»→«Salté...» (p44), y «a un hombre que... se le abalanzó» mantenido tal cual porque el libro mezcla deliberadamente "jump at" y "jump up at" en el mismo Focus Point (p62).

Desajustes español/inglés resueltos alineando el español al inglés: p72 «saltó de un coche al otro» → «de un vagón al otro» (EN «from one carriage to another»), y p73 FP4 «Lo deberías haber visto brincando... con los otros cachorros» → «La deberías haber visto...» (EN «seen her bounding»); en el tercer ejemplo del mismo Focus Point «el dueño de otro perro saltó hacia mí» → «vino brincando hacia mí» (EN «came bounding over to me»).

El libro 110 tiene 82 páginas individuales; `sources/english/Libro 110.ocr.txt`, sin dividir. Verbos estrella: "to reach" y "to achieve" (en básico "reach that/those/it/them" con "too high"/"too far away"/"not that high" y la estructura "too high for us to reach them", los adjetivos posesivos, los cuantificadores "both of us"/"neither of us"/"all of us"/"none of us", "to reach someone" en el sentido de 'contactar' con el genitivo sajón, "to reach a place" con "on time"/"in time"/"early"/"late"/"mid", y la presentación de "to achieve a lot"/"goals"; en intermedio "reach a place" con "by/at", el presente perfecto con "yet", el vocabulario del tráfico ("traffic jam", "to get stuck in", "rush hour traffic", "detour", "shortcut"), los sinónimos de contactar ("to get in touch with", "to contact", "to get through to"), el primer condicional con los phrasal verbs "to speed up"/"to hurry up"/"to slow down"/"to leave for", "achieve" + sustantivos (goals, the highest grade, objectives, dreams, aims) con question tags y "despite"/"in spite of", y las expresiones "sooner or later"/"right away"/"to take risks"/"without a doubt"/"as long as"; en avanzado "reach" + preposiciones (out/across/into/over/for), "to reach an agreement"/"a compromise"/"your limit"/"saturation point"/"one's goal", los sustantivos "achievement"/"accomplishment"/"feat"/"outstanding achievement", "achieve" + goals/success/targets/objectives con "to put your mind to it" y "to set out", los adjetivos "achievable"/"obtainable"/"attainable"/"feasible" con "to stick to", y las expresiones "to reach out", "out of/within one's reach", "to reach boiling point" y "to reach the end of one's tether"). Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 21.6%, on-page 21.6%, es-leak 0, niveles 90/89/90.

Balance 90/89/90: el Focus Point 5 del Momento «Reach a place» (p37, intermedio) es un «Repaso» que reimprime literalmente el segundo ejemplo del Focus Point 4 de la misma página («Why hasn't she reached London yet?»), anverso y reverso idénticos. No hay forma de desambiguarlo, así que se ha descartado el duplicado en vez de inventar una marca en el anverso.

Correcciones de OCR en el 110: «They've still trying to contact»→«They're still trying...» (p35), «Los juguetes no están demasiado lejos»→«Las cajas...» (p3, el inglés dice "The boxes aren't too far away"), «El amigo de mi hermano»→«El hermano de mi amigo» (p13, EN "My friend's brother"), «Ella saba que había llegado»→«sabía» (p61), «Ella leva trabajando»→«lleva» (p61), «sus objetivos de ventas del primer trimestre» con «el primer trimestre»→«este trimestre» (p61, EN "this quarter"), y «pudiesemos»→«pudiésemos» (p70).

Desajustes español/inglés resueltos alineando el español al inglés: p6 FP2 los tres ejemplos de "neither" venían con un español de tipo «Él no puede... y yo tampoco puedo» que no concuerda con el sujeto inglés, reescritos como «Ninguno de nosotros/ellos/vosotros dos puede...» (EN "Neither of us/them/you"). p31 FP5 «¿Crees que ella llegará a Manchester...?» → «¿Crees que llegarás...?» (EN "Do you think you'll reach"). p16 «todas esas metas» → «todas las metas» (EN "all the goals"). p45 «la puntuación que necesitas» → «las puntuaciones que necesitas» (EN "the scores that you need"). p45 «cumplirá sus sueños sin lugar a dudas» → «cumplirá sus propósitos...» (EN "she'll achieve her aims"). p69 FP5 «los objetivos del trimestre» → «los objetivos del primer trimestre» (EN "the first quarter objectives").

El libro 111 tiene 83 páginas individuales; `sources/english/Libro 111.ocr.txt`, sin dividir. Verbos estrella: las cuatro operaciones aritméticas ("to add", "to subtract", "to multiply", "to divide"). En básico, "to add" con "to get"/"to add (up)"/"to add up" ('cuadrar')/"in one's head"/"How long does it take...?", el vocabulario de cocina ("some", "a touch of", "a pinch of", "a bit of", "a drop of"), "to multiply by" con "hands up"/"multiplication"/"equals", "to divide" con "in half"/"divide by"/"between both of you"/"among everyone"/"division", los sinónimos "to split"/"to cut into"/"to separate"/"to distribute", y "to subtract from"/"subtraction"/"minus"/"to deduct from". En intermedio, "to add" en sus tres acepciones castellanas con "it'll have to do"/"for now"/"to do the trick", las preposiciones "add on"/"add to"/"add up" más "plus", los sinónimos de restar ("to subtract from", "to take away from", "to detract from", "to deduct from", "to debit from"), "times"/"by"/"multiplying by the minute"/"to double", "divide by"/"divide into"/"divide" como sustantivo/"to split"/"difference of opinion", y el popurrí de expresiones ("to add fuel to the fire", "to add insult to injury", "to bridge the divide", "to add to one's point", "torn between"). En avanzado, el tercer condicional con "to add something", "Could I just add...?", "to add to" ('realzar'), "to add figures" con "takings", "to add up" con "no matter what", "to add value to"/"to add to the tension"/"plus", "to deduct"/"to take away"/"to debit" con "whatsoever"/"to subtract" con "a matter of"/"to detract", "times" con "gross salary/wage", "yield", "ten-fold"/"several-fold", "double", "down the middle"/"divided into two camps"/"divvy up"/"bridge the divide"/"split", y "work out"/"to get"/"equals"/"to end up with"/"figure out". Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 20.4%, on-page 20.4%, es-leak 0, niveles 90/90/90.

Correcciones de OCR en el 111: «He's gets the right answer»→«He gets...» (p2), «Nunca lego al resultado»→«Nunca llego...» (p2), «Add (up) those two figures» con español «estas dos cifras»→«these two figures» (p2), «2700 menos 250 es 450?»→«¿700 menos 250 es 450?» (p17), «it'I have to do»→«it'll have to do» (p30), «they add it them»→«they add to them» (p34), «Des it detract»→«Does it detract» (p35), «35 by 3 is 105 OT course»→«of course» (p41), «to add insult te injury»→«to» (p44), «Have ever been torn»→«Have you ever been...» (p45), «brought out the flavour out in the dish»→«...the flavour in the dish» (p58), «you'll add fuel the fire»→«add fuel to the fire» (p61), y los acentos perdidos «Dividi»/«dividio»/«dividi» (pp. 42, 72).

Desajuste español/inglés resuelto alineando el español al inglés: p73 FP3 «Los ingresos del año pasado por 12 equivalen...» → «Los ingresos de este mes por 12...» (EN "This month's takings times 12").

El libro 112 tiene 82 páginas individuales; `sources/english/Libro 112.ocr.txt`, sin dividir. Verbos estrella: "to test" y "to prove". En básico, "test" como sustantivo con "to do"/"to have"/"to take"/"to give"/"to sit a test", "to test someone/oneself/something" ('probar' y 'analizar') y "Don't test my patience!", "to pass"/"to fail"/"to give back"/"to get back"/"to cheat on"/"to not pass", los sinónimos "to check"/"to analyse"/"to evaluate"/"to examine"/"to quiz", "to prove a theory"/"Prove it!"/"to prove true/false"/"to prove guilty/innocent"/"to turn out", y "to test positive/negative" con "alcohol test"/"drug test"/"lie detector test". En intermedio, "driving test"/"MOT test"/"theory test"/"test drive"/"crash test", los sinónimos "try out"/"dry run"/"to sample"/"trial"/"assessment", "a test of strength/initiative/loyalty/character/resolve", "pregnancy test"/"psychological test"/"allergy test"/"personality test"/"animal testing", "to have nothing to prove"/"to prove your innocence"/"to prove too great a risk"/"to prove someone right/wrong"/"to prove a point", y "to flunk"/"to retake/redo"/"to resit"/"to ace"/"to pass with flying colours". En avanzado, "to have proof"/"to be proof"/"living proof"/"proof of purchase"/"the proof is in the pudding", "IQ test"/"aptitude test"/"proficiency test"/"endurance test"/"placement test", "it proved to be a hit/flop/dud/red herring/anomaly", "to stand the test of time"/"to put to the test"/"to carry out a test"/"test ban"/"test match", "waterproof"/"draught-proof"/"tamper-proof"/"bullet-proof"/"burglar-proof", y "means test"/"screen test"/"patch test"/"test tubes"/"acid tests". Focus Points en el layout habitual (2–7/12–17, 30–35/40–45, 58–63/68–73). Auditor: grounded 18.1%, on-page 18.1%, es-leak 0, niveles 90/90/90.

Correcciones de OCR en el 112: «or rhe term»→«of the term» (p3), «The theory test is imposible!»→«impossible» (p31), «I can't believe your trying to cheat»→«you're trying» (p61), «it will be worth it in the long run» con «mistake somewneres»→«somewhere» (p45), «he burst into tears» sin cambios pero «el coche se estropeo»→«estropeó» (p31), «le contrato para el papel»→«contrató» (p72), «Mi profesor de Física se enfado»→«enfadó» (p73), «proved to be an anomary»→«anomaly» (p63), y «tines que someterte»→«tienes que» (p72). El tercer ejemplo del Focus Point 3 de la p39 ("to sample") venía cortado en el OCR; verificado contra `sources/english/Libro 112__pngs/033.png`, el inglés completo es "They were giving away free samples of the new flavour but the queue for them was enormous."

Desajustes español/inglés resueltos alineando el español al inglés: p35 FP5 «una prueba de determinación en algún momento» → «una prueba de fe...» (EN "a test of faith"); p41 FP5 «Las pruebas en animales es un tema controvertido» → «...son un tema controvertido» (concordancia). En la p6 (Focus Points 1 y 2 del Momento «Pass or fail?») y en la p13 (Focus Point 4) el primer ejemplo es un diálogo de dos réplicas; se ha conservado como una sola tarjeta con ambas líneas separadas por rayas.
