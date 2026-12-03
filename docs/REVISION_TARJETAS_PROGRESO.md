# Revisión de anverso/reverso de todas las tarjetas — progreso

Archivo de estado para que la revisión **no se pierda ni haya que empezar de cero** si se borra el
contexto. Actualizar la sección «Estado» y el «Registro de hallazgos» cada vez que se avance.

## Qué se está revisando y qué no

**Objetivo:** encontrar tarjetas cuyo anverso y reverso no se correspondan — el caso que describe el
usuario es *«anverso sobre una piscina, reverso con la traducción sobre un perro»*, es decir, un
reverso que pertenece a otra tarjeta.

**En alcance (73.481 tarjetas):** sólo las que pretenden ser **traducción literal**.
- Inglés: `src/data/vaughan-intensive-english-*/nivel-{1,2,3}.json` (ES→EN), 32.516.
- Alemán: `src/data/willkommen-vaughan-*/sektion-{1,2,3}.json`, **sólo las `s{N}-t{NNN}`** (ES→DE).
- Alemán: `src/data/willkommen-vaughan-*-words/*.json` — `sustantivos`, `verbos`,
  `adjetivos-adverbios` (ES→DE) y `mix` (**DE→ES, dirección invertida**).

**Fuera de alcance:** las tarjetas `s{N}-g{NNN}` de las Sektionen alemanas (2.520). No son
traducción, son preguntas de gramática/cultura con respuesta larga, así que no tiene sentido
compararlas palabra por palabra. Fueron la inmensa mayoría de los falsos positivos iniciales.

**Regla importante:** el libro es español de **España**. `coger`, `ordenador`, `móvil`, `aparcar`,
`vosotros`, `billete`, `bizcocho`… son correctos y **no** son errores de traducción. El léxico del
detector se construye del propio corpus, así que este vocabulario se aprende como normal.

## Método (no es lectura a ciegas de 76.000 tarjetas)

Las herramientas están en `tools/review-cards/` y son reproducibles:

| script | qué hace |
|---|---|
| `01-extract.py` | vuelca las 76.001 tarjetas de `src/data/**` a un TSV con procedencia |
| `02-score.py` | construye un **léxico de traducción** del propio corpus (co-ocurrencia + Dice ≥0,08, más coincidencia de cognados por prefijo) y puntúa cada tarjeta por solapamiento léxico anverso/reverso |
| `03-neighbour-swap.py` | para cada tarjeta floja, comprueba si el reverso de una **vecina** (±6) encaja mejor → detecta cruces y desplazamientos |
| `04-dup-backs.py` | reversos **idénticos** en anversos distintos (síntoma de copiar/pegar) |
| `05-numbers.py` | descuadres de **cifras** entre anverso y reverso |

**Razonamiento del alcance:** un cruce verdadero («piscina»/«perro») tiene solapamiento léxico
**cero** por definición. Por eso basta con leer a mano el bucket de puntuación 0 en vez de las
70.035 tarjetas puntuables. Ese bucket son **1.640** tarjetas, divididas en tres tiers por número
de palabras de contenido (`min(nes,nfw)`):

- **Tier A — 104** tarjetas de oración (≥4 palabras de contenido por lado). Es donde un cruce
  tipo «piscina/perro» se vería con seguridad. → `tools/review-cards/out/tierA.tsv`
- **Tier B — 525** tarjetas cortas (2–3 palabras). → `out/tierB.tsv`
- **Tier C — 1.011** tarjetas de una palabra (sobre todo capas `-words` del alemán). → `out/tierC.tsv`

## Estado

| fase | estado |
|---|---|
| Extracción + léxico + puntuación | **Hecho** (70.035 tarjetas puntuadas, 1.640 con score 0) |
| `04-dup-backs` (reversos duplicados) | **Hecho — 0 hallazgos** |
| `05-numbers` (cifras, dígito contra dígito) | **Hecho — 31 avisos, 0 errores reales** (todos son 24h→12h, décadas, `stone`/kilos, fechas alemanas `5.6.`) |
| `03-neighbour-swap` a nivel de oración | **Hecho — 23 candidatos, 0 errores reales** (el léxico no conocía sinónimos idiomáticos) |
| Tier A (104) — lectura manual | **Hecho — 0 errores** (todas eran traducciones idiomáticas correctas) |
| Tier B (525) — lectura manual | **Hecho — 0 errores** |
| Tier C (1.011 → 860 pares únicos) — lectura manual | **Hecho — 4 errores en frases + destapó el problema de las capas `-words`** |
| Auditoría dirigida del bloque `mögen` | **Hecho — 4 corregidas** |
| Dirección invertida en Sektionen (1.205 tarjetas) | **Hecho — no es error**: las 1.205 tienen gemela correcta; es un bloque deliberado de práctica inversa DE→ES |
| Glosas contradictorias entre libros (capas `-words`) | **Hecho — 27 avisos, 0 errores** (polisemia legítima: `das Mal` = vez/tiempo, etc.) |
| **Glosas españolas mediadas por el inglés en capas `-words`** | **Hecho — 836 tarjetas corregidas en 80 ficheros** |
| Erratas alemanas recuperables en capas `-words` | **Hecho — 68 tarjetas** (adjetivos sustantivados + 4 palabras mal escritas) |
| Acentos y concordancia en anversos españoles | **Hecho — 11 tarjetas** |

**La revisión está completa.** `npm run build` correcto y los 689 ficheros JSON validados después
de todos los cambios. Los detectores vuelven a dar cero.

## Registro de hallazgos

Formato: `fichero · card id · qué estaba mal · qué se puso · de dónde sale la corrección`.

### Corregidos

Todos en `src/data/willkommen-vaughan-6/sektion-3.json` (Sektion «mögen»), clase **inversión de
sujeto/objeto**: el alemán y el español no hablaban de la misma persona.

| card | antes (anverso) | ahora (anverso) | reverso | por qué |
|---|---|---|---|---|
| `s3-t069` | Tú le caes bien (él). | **Te cae bien (él).** | `Du magst ihn.` | `Du magst ihn` = sujeto *du*, objeto *ihn*. El anverso anterior significaba `Er mag dich`, que ya es `s3-t066`. Se sigue la convención de `s3-t068` (`Me cae bien (él).` = `Ich mag ihn.`) |
| `s3-t074` | Me cae muy bien. | **Me caes muy bien.** | `Ich mag dich sehr.` | con `dich` el verbo español va en 2ª persona. Lo confirma la propia tarjeta de gramática `s3-g017` del fichero: «Ich mag dich sehr. (Me caes muy bien.)» |
| `s3-t075` | Le cae muy bien (a él). | **Le caes muy bien (a él).** | `Er mag dich sehr.` | igual; convención de `s3-t066` (`Le caes bien (a él).`) |
| `s3-t076` | Le cae muy bien (a ella) también. | **Le caes muy bien (a ella) también.** | `Sie mag dich sehr.` | igual; convención de `s3-t067` |

Comprobado que esas cadenas erróneas **no se propagaron** a ningún otro libro ni a las capas `-words`.

### Corregido: glosas inglesas en las capas `-words` del alemán

**El hallazgo gordo.** Las capas derivadas `verbos.json`, `adjetivos-adverbios.json` y `mix.json`
de los libros alemanes se glosaron al español pasando por el **inglés** del verbo alemán, no por el
alemán. Resultado: anversos que no tienen nada que ver con el reverso, que es justo lo que reportó
el usuario. Ejemplos confirmados:

| anverso (mal) | reverso (bien) | inglés intermedio | anverso correcto |
|---|---|---|---|
| señorita | `verpassen` | miss | perder (un tren, una cita) |
| último | `dauern` | last | durar |
| libro | `buchen` | book | reservar |
| tienda | `aufbewahren` | store | guardar |
| tren | `trainieren` | train | entrenar |
| hierro | `bügeln` | iron | planchar |
| anillo | `klingeln` | ring | sonar / llamar al timbre |
| fregadero | `sinken` | sink | hundirse |
| izquierda | `überlassen` | left | dejar |
| fuego | `feuern` | fire | despedir |
| contrato | `zusammenziehen` | contract | contraer |
| correcto | `korrigieren` | correct | corregir |
| ayuda | `helfen` | help | ayudar |
| lluvia | `regnen` | rain | llover |
| trabajo | `funktionieren` | work | funcionar |
| orden | `bestellen` | order | pedir |

**Corregidas 836 tarjetas en 80 ficheros** (`verbos.json` y `mix.json`). El reverso alemán era
correcto; se rehízo el anverso español. **La glosa nueva no es inventada**: sale de cómo traduce
el propio libro ese verbo en sus Sektionen, que se volcaron como evidencia antes de decidir cada
una. Script reproducible y con la tabla completa: `tools/review-cards/06-fix-verb-glosses.py`
(ejecútalo sin argumentos para un dry-run, con `--apply` para escribir).

No afecta a las Sektionen ni a nada del inglés. Los falsos positivos del detector (adverbios y
participios legítimos como `mañana || morgen`, `prohibido || verboten`, `juntos || zusammen`) se
dejaron intactos, igual que las glosas correctas que ya había.

### Corregido: erratas alemanas y acentos

Adjetivos sustantivados mal declinados en los reversos (**56 tarjetas**):
`das Gutes` / `der Guter` → `das Gute`; `das Bestes` → `das Beste`; `der Anderer` → `der Andere`;
`der Letzter` → `der Letzte`; `der Deutscher` → `der Deutsche`.

Palabras alemanas mal escritas, corregidas con la evidencia de las Sektionen (**12 tarjetas**):
`karieren` → `kariert` (anverso «inspector» → «de cuadros»), `kleinern` → `kleiner`,
`letzen` → `letzten`, `pesen` → `die Spesen` (anverso «gastos» → «los gastos / las dietas»).

Anversos españoles (**11 tarjetas**): `el ultimo` → `el último`, `la reunion` → `la reunión`,
`ser dificil` → `ser difícil`, `ven aqui` → `ven aquí`, `el mas joven` → `el más joven`, y
`No tengo gana.` → `No tengo ganas.` (`willkommen-vaughan-5/sektion-2.json`, `s2-t047`).

### Sin arreglo posible (2 tarjetas, quedan como estaban)

Dos entradas de `willkommen-vaughan-47-words` y `willkommen-vaughan-24-words` están corrompidas en
origen y no hay forma de deducir qué palabra alemana pretendían: `exen || exen` y
`refugio || habern` (`habern` no existe en alemán; probablemente venía del inglés *haven*). No se
tocan para no inventar contenido: habría que mirar el PDF del libro.

## Cómo reanudar

```bash
python3 tools/review-cards/01-extract.py     # regenera cards.tsv en $CLAUDE_JOB_DIR/tmp
python3 tools/review-cards/02-score.py       # regenera scored2.tsv
# los tiers ya están congelados en tools/review-cards/out/tier{A,B,C}.tsv
```
Luego seguir por el primer tier marcado «Pendiente» en la tabla de Estado.
