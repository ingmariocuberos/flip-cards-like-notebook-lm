# Plan orgánico — meter el alemán en la vida, no en la agenda

> Complementa a [PLAN_ALEMAN.md](PLAN_ALEMAN.md), **no lo sustituye ni le roba minutos**.
> Aquel ocupa 80 min/día de estudio; este ocupa huecos que ya gastas igualmente.
> Creado el 15/12/2026.

**El principio**: lo orgánico no es un método de estudio, es dejar de tener un hueco de
estudio. El idioma deja de ser la tarea y pasa a ser el medio en el que haces cosas que ya
ibas a hacer.

**El permiso que no sabías que tenías**: con el Buch 12 ya conoces el **74 %** del vocabulario
de toda la colección. Estás mucho más listo para contenido real de lo que crees. Llevas meses
esperando a «estar preparado» y ya lo estás.

---

## Esta noche (12 minutos)

1. Abre **`materiales/libros/gleis-fuenf.epub`** en el **móvil** y lee **solo el capítulo 1**.
   No subrayes, no busques palabras, no apuntes nada. Si no entiendes una frase, sigue.
   El único objetivo es terminar el capítulo 1 **queriendo saber qué pasa en el 2**.
2. Cambia el idioma de tu **móvil** a alemán. El portátil todavía no.

---

## Dónde entra el alemán sin añadir nada

| hueco | qué pones | min | fricción a eliminar ANTES |
|---|---|---|---|
| Ducha / afeitarte | *ZEIT Verbrechen* | 10–15 | Descarga 3 episodios hoy; que no dependa del wifi |
| Cocinar / fregar | Lo mismo, o *Easy German* | 20 | Altavoz en la cocina, ya emparejado |
| Transporte / paseo | Tus 15 pistas de shadowing | 15–25 | Playlist offline **ya ordenada**: elegir qué oír es el momento en que se abandona |
| **Gimnasio** | **Nada. Es tu sitio.** | — | — |
| Antes de dormir | 1 capítulo de *Gleis fünf* | 8–12 | El epub **en el móvil**, no en el portátil |
| Tiempo muerto de móvil | r/de, r/Fragreddit | el que caiga | Accesos directos en la pantalla de inicio, donde ahora está Instagram |

Esto son **0 minutos nuevos**.

### Las primeras 3 semanas no vas a entender casi nada

Es normal y no es un fallo. Tu trabajo esas semanas es solo que **te suene a idioma y no a
ruido**. Regla: si pillas una palabra suelta cada 20 segundos, vas bien. **No rebobines nunca.
No pongas transcripción.** Hacia el día 20 empezarás a pillar frases enteras de golpe.

---

## Contenido real, por dificultad

### Empieza aquí (esta semana)

- **Nicos Weg (DW)** — serie gratuita; el protagonista es **un español** que llega a Alemania y
  pierde el pasaporte. A1 y A2 completos, con vídeo. → <https://learngerman.dw.com>
  *(Sí, es DW. Pero es una serie con trama, no el curso con huecos que detestas. Pruébala un
  capítulo y si te aburre, fuera sin discusión.)*
- **Easy German (podcast)** — conversación real sin guion, despacio. Para la cocina.

### Media (enero–febrero)

- **ZEIT Verbrechen** — el true crime alemán nº 1: dos periodistas charlando de casos reales.
  Es *conversación*, no narración: ritmo humano y vocabulario repetitivo. Tu caballo de batalla.
  → <https://www.zeit.de/serie/verbrechen>
- **Mordlust** — alternativa más joven y rápida.
- **Creepypasta alemana en YouTube** — *Dr. Eugen Zargota*, *Schattenwelten* (Kati Winter),
  *HörspielFactory*. Narración lenta, voz clara, historias cerradas de 20 min. Hecho para ti.
- **Der Pass** (serie) — asesinatos rituales en la frontera germano-austríaca. Subtítulos
  **en alemán**, nunca en español.

### Tu oficio (lo más fácil para ti: empieza ya)

- **programmier.bar** — desarrollo web y móvil, semanal. Entenderás el 40 % desde el primer día
  porque media terminología es inglesa. → <https://www.programmier.bar>
- **heise Developer** — noticias técnicas. Sustituye una visita diaria a Hacker News por esta.
  No añades lectura: cambias de sitio donde ya leías. → <https://www.heise.de/developer/>
- **Working Draft** — frontend semanal, más denso.

### NO toques todavía: *Dark*

La vas a querer ver ya. Audio susurrado, dialecto y tres líneas temporales: verla ahora solo te
confirmará que «no estás preparado». **Resérvala para marzo. Que sea tu premio, no tu examen.**

---

## Tus tres lecturas abandonadas

No son ejercicios. Son **tres novelas cortas tuyas que no tiene nadie más**, escritas con tu
propio vocabulario.

| libro | qué es | palabras | cobertura con lo que ya sabes |
|---|---|---|---|
| *Das Licht im alten Haus* | casa encantada, 20 escenas | 1.172 | **85,5 %** |
| *Gleis fünf* | thriller de estación, 24 capítulos | 1.146 | 70,2 % |
| *Der falsche Freund* | misterio de suplantación, 24 capítulos | 1.083 | 70,9 % |

- **Un capítulo por noche.** *Gleis fünf* son 24: diciembre entero.
- **Prohibido el diccionario mientras lees.** Si una palabra te mata, subráyala y sigue; al
  cerrar el libro, mira **una sola**.
- Al acabar *Gleis fünf*, **reléelo entero de un tirón** una noche. Entenderás casi todo, y esa
  sensación —«esto lo leo»— es lo que va a sostener los próximos seis meses.

### El audio ya existe (15/12/2026)

Generado con `tools/audio/make-audio.py`, que interpreta las indicaciones del propio guion
(`/` pausa corta, `//` larga, `[PAUSA 3 s]`, `[LENTO]`, `[SUSURRO]`) y sintetiza con la voz
alemana **Anna** de macOS. Todo local, sin servicios externos.

```
materiales/audio/shadowing/   15 pistas  (versión lenta + versión natural en el mismo fichero)
materiales/audio/listening/    6 episodios de terror
```

Para regenerarlo, o probar otra voz (`say -v '?'` lista las disponibles):

```bash
python3 tools/audio/make-audio.py --voice Anna
python3 tools/audio/make-audio.py --dry-run   # ver qué haría sin escribir nada
```

El audio no se versiona (está bajo `materiales/`, que está en `.gitignore`): se regenera
en un minuto desde los guiones, que sí son la fuente.

**Pásalo al móvil y haz la playlist offline hoy.** Es la fricción que hay que eliminar antes
de que los huecos de ducha, cocina y paseo sirvan para algo.

### Por qué llevaban meses muertos

No eran audio: eran *guiones* con indicaciones de montaje (`[GANCHO, SUSURRO]`, `[PAUSA 3 s]`,
«85 palabras por minuto»). No se podían escuchar. Por eso llevaban meses sin tocarse — no era
pereza, es que faltaba un paso de producción que nunca ocurrió.

Nota sobre la duración: los guiones indican 3–5 minutos por episodio, pero eso contaba con
efectos de sonido y varias voces. La síntesis sale más corta (~1,5 min por episodio). Es el
mismo contenido, sin el montaje.

Los **12 roleplays** sí están listos tal cual, y traen variaciones deliberadas
(*Berlin/Bonn*, *cinco/diez minutos*) con la nota: «el objetivo es producir frases, no
memorizar un diálogo fijo». Necesitan una segunda persona.

---

## Hablar con humanos

Ningún LLM te va a dar nervios, y **los nervios son la mitad de la habilidad**.

**Dónde**: el *Stammtisch* del Goethe-Institut o un intercambio local (Meetup / Tandem
presencial), y el Discord de **r/German**, con canales de voz abiertos a toda hora.

**Empieza por voz, no por cara.** Discord primero: entra, no digas nada la primera vez, escucha
20 minutos. Eso ya es asistir.

**Los primeros 10 minutos, literalmente:**

1. Ten tres frases escritas y dilas tal cual:
   - *„Hallo, ich bin Mario. Ich lerne seit Juni Deutsch."*
   - *„Ich bin Softwareentwickler."*
   - *„Sprich bitte langsam, ich verstehe noch nicht alles."*
2. **La tercera es la llave**: dicha de entrada, convierte tu nivel en un dato y no en una vergüenza.
3. Luego **pregunta y escucha**: *„Und du? Woher kommst du?"* Que hablen 8 de los 10 minutos.
   No tienes que producir: tienes que estar ahí.
4. Cuando te bloquees: *„Wie sagt man…?"* y lo dices en inglés. Nadie se molesta. Jamás.
5. Vete a los 15 minutos si quieres. Haber estado 15 minutos cuenta como entero.

---

## Tu oficio como inmersión

- **Móvil en alemán ya**; el portátil, en enero.
- **Tus commits, en alemán.** Mensajes cortos e imperativos: es exactamente la gramática que
  estás estudiando, aplicada a algo real. Este repo es el sitio para empezar.
- Cuando busques documentación de algo que **ya dominas** (React, Vite), busca la versión
  alemana. Entiendes el contenido de antemano, así que el idioma es lo único nuevo — y por eso
  se pega.

---

## El mecanismo es el placer, no la disciplina

**El día que no te apetezca nada**, el mínimo no se negocia: *pon un podcast alemán de fondo
mientras haces otra cosa y no entiendas nada*. Eso es un día cumplido.
**No hay días cero, hay días de fondo.**

### Tres señales para abandonar algo

1. **Lo aplazas dos veces seguidas** → la fricción es demasiado alta. Arregla la fricción
   (descárgalo, muévelo de pantalla), **no tu actitud**.
2. **Te descubres mirando cuánto queda del episodio** → ese contenido te aburre. Es permiso
   para cambiarlo, no para parar.
3. **Abres la app de tarjetas con alivio porque es más fácil que leer** → lo orgánico se te
   volvió deber. Déjalo una semana entera, sin culpa, y vuelve con otro contenido.

### Y la señal de que funciona

Que un día quieras saber cómo acaba el capítulo más de lo que quieras irte a dormir.
