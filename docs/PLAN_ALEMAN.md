# Plan de alemán — del Buch 12 al Buch 50 (v2)

> Revisado el 15/12/2026 tras someter el plan original a dos revisores: uno de adquisición
> de segundas lenguas y otro de métodos no convencionales. Lo que sigue es lo que quedó en pie.

**Fin del Buch 50: 26/06/2027.** 117 Sektionen, 15.309 tarjetas.

## Lo que estaba mal en el plan v1

| v1 | por qué era un error | v2 |
|---|---|---|
| Voltear la tarjeta y juzgar mentalmente | **No es producir.** Mirar el reverso y pensar «sí, eso iba a decir» es autoengaño sistemático: reconocimiento disfrazado | Escribir la respuesta **antes** de poder voltear |
| Repaso = las tarjetas de ayer | El hueco de 24 h era el único espaciado que existía. No hay toque a 3, 7 ni 21 días: una tarjeta marcada «entendida» podía no volver jamás | Repaso = **lo que vence hoy** según intervalos |
| Sábado: repasar lo fallado | Lo fallado ya se repasa por fuerza. Lo peligroso es lo que diste por sabido hace tres semanas | Sábado: **isla de lenguaje + conversación** |
| 25 min repaso / 60 min material nuevo | Invertido respecto a la evidencia: lo que fija es la recuperación productiva, no el input | **25 / 30 / 25** (ver abajo) |
| 5 Sektionen/semana hasta el 50 | ~700 tarjetas nuevas/semana con ~1,2 exposiciones cada una, cuando el conocimiento productivo estable pide 6-10 encuentros espaciados. «Llegarás al Buch 50 recordando el Buch 45» | Ritmo **por fases** |

## Por qué el ritmo va por fases

Dos medidas sobre el propio corpus:

1. **Cobertura léxica.** En el Buch 12 ya conoces 3.325 formas = **74 %** de todas las palabras
   que aparecerán hasta el Buch 50. El 80 % llega en el Buch 16, el 90 % en el 26, el 95 % en el 32.
   Los Bücher 33-50 son 18 libros y solo compran **el último 5 %**.

2. **Carga gramatical.** Está delante, no detrás: **51 %** de las Sektionen de los Bücher 12-32
   tienen tema gramatical explícito, frente a solo **15 %** en los 33-50.

Conclusión: los libros 12-32 merecen trato completo; los 33-50, modo ligero **salvo 8 excepciones**.

| fase | Bücher | Sektionen | ritmo | tratamiento | hasta |
|---|---|---|---|---|---|
| **1** | 12–20 | 27 | 4/sem | completo | 29/01/2027 |
| **2** | 21–32 | 36 | 3/sem | completo | 23/04/2027 |
| **3** | 33–50 | 54 | 6/sem | ligero* | 26/06/2027 |

\* **Ligero** = audio + `mix` + solo las tarjetas que falles a la primera, sin pase completo.
Las 8 Sektionen marcadas 🔴 en el calendario son la excepción: van a trato completo aunque
caigan en la fase 3. Son las que traen Konjunktiv II, pluscuamperfecto y condicionales irreales.

## El día (80 min, lunes a viernes)

| min | bloque | regla |
|---|---|---|
| **25** | **Producción forzada**: lo que vence hoy | Escribes la frase alemana **antes** de ver el reverso. Si no sale en 5 s, es fallo. Sin excepciones |
| **30** | **Sektion nueva**: audio primero, texto después | Mantén ese orden: oído antes que ojo |
| **25** | **Activación**: isla de lenguaje o conversación con vocabulario cerrado | Output libre, turnos de 4+ palabras en alemán |

**Sábado** (80 min): 40 min repaso largo entremezclado por tema gramatical + 40 min isla/conversación.
**Domingo**: vacío de verdad. Es colchón, no premio.

## Qué construir, en este orden

| # | qué | coste | por qué va aquí |
|---|---|---|---|
| 1 | **Campo de producción obligatorio** antes de habilitar el botón de voltear, con 5 s | ~medio día | Unánime entre los dos revisores. «Sin esto, todo lo demás mide ruido». No lo dejes a tu honestidad: que lo bloquee el código |
| 2 | **Estado no binario**: `{status, due, interval, reps, lapses}` en `progress.js`; `startReview` filtra por vencimiento en vez de barajar `understood` | ~1 día | 3 botones y multiplicadores fijos: fallo → 1 día, costó → ×1,6, fácil → ×2,5. **Guarda `reps` y `lapses` desde el primer día** aunque no los uses: guardarlos es gratis, recuperarlos retroactivamente es imposible |
| 3 | **Diagnóstico de fallo**: al caer una frase, descomponerla contra la capa `-words`, preguntarte qué componente falló, y servir drill de palabra (léxico) o 5 frases hermanas con el mismo patrón (estructura) | ~2 tardes | Resuelve tu objeción a las `-words` sin crear un mazo nuevo. Condición: la palabra rescatada **no cuenta como repasada hasta que la frase entera sale bien** |
| 4 | **Interlocutor con vocabulario cerrado** sobre `PracticeConversation` | ~fin de semana | Ver las tres mitigaciones obligatorias abajo. No esperes a avanzar: con 3.325 formas ya tienes material de sobra |
| 5 | **Generador de islas de lenguaje**: filtra el corpus por tema y campo semántico y propone 12-15 frases para un monólogo tuyo | ~1 día | Casi solo una query sobre el corpus. Seis islas cubren el 70 % de una conversación social real |

Fuera del plan hasta marzo: FSRS-5 completo y shadowing. El paso 2 deja los datos listos para migrar.

### Las tres mitigaciones del interlocutor (no son opcionales)

La idea es potente, pero «i+1 garantizado» es falso y tiene un fallo real: **un LLM atado a tus
lemas produce alemán sintácticamente plano, y ese es el modelo que vas a imitar.** Si no lo
corriges construyes un pidgin que luego hay que desaprender.

1. **Ventana abierta del 10-15 %** de léxico fuera de lista, marcado visualmente.
2. **Prohibido simplificar la sintaxis.** Solo se restringe el léxico.
3. **Corrección de caso y orden al cerrar el turno**, nunca durante.

Y el valor real está en **tu** lado: el sistema debe exigirte turnos de 4+ palabras en alemán
y rechazar el español. El 87 % de tus frases ya cumple ese umbral, así que el listón está calibrado.

## Qué medir (y qué ignorar)

- **Tasa de primer recall a 7 días**, sobre tarjetas no repetidas desde su día 1. **Es el único
  número que dice si aprendes o pasas páginas.** Objetivo >70 %. Si estás en 40 %, el ritmo sobra
  — y lo sabes en una semana.
- **Latencia por tarjeta.** Correcto en 8 s no es conocimiento utilizable. La mediana debe bajar.
- **Lapses.** Una tarjeta con ≥3 recaídas señala un tema gramatical que hay que reabrir, no una tarjeta.
- **Deuda de repaso.** Si las vencidas crecen dos semanas seguidas, el plan está roto. No se negocia.
- **Ignora**: tarjetas hechas por día, rachas, porcentaje de libro completado.

## Adherencia (ya procrastinaste una vez; no invoques fuerza de voluntad)

1. **Deuda visible, no racha.** Las rachas castigan el fallo y provocan abandono al romperlas.
   Que la app mueva la fecha en tiempo real: si pierdes tres días no dice «perdiste tu racha de
   40», dice **«26/06/2027 → 10/07/2027»**. Coste informativo, no moral, y recuperable.
2. **Arranque de fricción cero.** Un atajo que a hora fija abra la app con la primera tarjeta ya
   en pantalla. La decisión de empezar es el único punto donde pierdes: elimínalo, no lo refuerces.
3. **Suelo mínimo: 10 tarjetas cuentan como día cumplido.** Los 80 min son el techo, no la
   condición. Un día de 10 mantiene el hábito y el algoritmo; un día de cero inicia la espiral.

Seguro extra opcional: 30 min con un nativo cada dos semanas, fecha fija y pagada. No por la
clase — por el plazo.

## Métodos descartados, para que no pierdas tiempo

| método | veredicto |
|---|---|
| **Birkenbihl** | La escucha pasiva es el núcleo y es lo peor sostenido. Lo salvable (decodificación literal) ya lo tienes gratis con el corpus alineado |
| **AJATT / input masivo** | Inaplicable con 80 min/día: funciona a escala de 1.000+ horas |
| **Fluent Forever** | La fase «nunca traduzcas, solo imágenes» es ideología. Tu corpus bilingüe es ventaja |
| **Goldlist** | Cero evidencia, y su mecanismo contradice lo medido |
| **Pimsleur / Michel Thomas** | Sirven, pero cerrados y lentos. Redundantes: ya tienes 50 libros graduados |
| **Shadowing** | A medias: prosodia sí, el resto no concluyente. 10 min/día como mucho, y no antes de marzo |
| **`mix.json` invertidos** | Solo calentamiento de 2 min. Son más fáciles; **no cuentan como repaso** |

## Punto de control: 31 de enero de 2027

Debes estar terminando el **Buch 20** y tener construidos los pasos 1 y 2. Si tienes el Buch 20
pero no el campo de producción, vas peor que si tienes el 17 con él: el ritmo es recuperable,
los meses de repaso falso no.

## Calendario

Marca cuando hagas la **Sektion**. 🔴 = trato completo obligatorio aunque esté en fase ligera.

| ✓ | día | Buch | S | tarjetas | tema |
|---|---|---|---|---|---|
| ☐ | mar 15/12/26 | 12 | S1 | 130 | el comparativo (II) — junto a sustantivos |
| ☐ | jue 17/12/26 | 12 | S2 | 130 | el superlativo |
| ☐ | vie 18/12/26 | 12 | S3 | 142 | Hallo! Wie geht's? + frío y calor |
| ☐ | lun 21/12/26 | 13 | S1 | 135 | ¿Cómo te sientes hoy? (verbos reflexivos) |
| ☐ | mar 22/12/26 | 13 | S2 | 123 | wissen (saber) + oraciones subordinadas |
| ☐ | jue 24/12/26 | 13 | S3 | 137 | das Wetter + mitnehmen / anziehen / ausziehen |
| ☐ | vie 25/12/26 | 14 | S1 | 175 | war — el pasado simple (sein) |
| ☐ | lun 28/12/26 | 14 | S2 | 158 | werden — el futuro |
| ☐ | mar 29/12/26 | 14 | S3 | 160 | el cuerpo — sein, haben y wehtun (doler) |
| ☐ | jue 31/12/26 | 15 | S1 | 148 | wissen, verstehen, glauben + subordinadas (con war) |
| ☐ | vie 01/01/27 | 15 | S2 | 155 | reden — hablar (+ mit, müssen, werden, können, möchten) |
| ☐ | lun 04/01/27 | 15 | S3 | 139 | sagen — el imperativo (+ können y sollen) |
| ☐ | mar 05/01/27 | 16 | S1 | 168 | leben + beide / keiner-keine-keins / alle |
| ☐ | jue 07/01/27 | 16 | S2 | 153 | haben en pasado (hatte) + vor / nicht mehr / als |
| ☐ | vie 08/01/27 | 16 | S3 | 157 | dürfen + man / erlaubt / verboten |
| ☐ | lun 11/01/27 | 17 | S1 | 158 | sich treffen (quedar) + zum/lass uns/an/vor-nach |
| ☐ | mar 12/01/27 | 17 | S2 | 106 | dar y pedir indicaciones (gehen/fahren/abbiegen, nach link |
| ☐ | jue 14/01/27 | 17 | S3 | 109 | kennen + oraciones relativas (jemand/niemand, der/die/das) |
| ☐ | vie 15/01/27 | 18 | S1 | 145 | geben + acusativo/dativo (es/ihn/sie + mir/dir/ihm/ihr/ihn |
| ☐ | lun 18/01/27 | 18 | S2 | 127 | seit (desde hace) + warten |
| ☐ | mar 19/01/27 | 18 | S3 | 170 | zurückkommen + verbos con zurück- (zurückfahren / zurückge |
| ☐ | jue 21/01/27 | 19 | S1 | 159 | geben (dativo + acusativo, können + geben) |
| ☐ | vie 22/01/27 | 19 | S2 | 162 | seit (desde) — horas, fechas, años, schon/erst y seit como |
| ☐ | lun 25/01/27 | 19 | S3 | 169 | denken + finden (dass / an + acusativo / obwohl) |
| ☐ | mar 26/01/27 | 20 | S1 | 166 | el pasado simple (Präteritum): wollte/musste/konnte/wusste |
| ☐ | jue 28/01/27 | 20 | S2 | 154 | wenn (cuando/si) + Bescheid sagen/losfahren |
| ☐ | vie 29/01/27 | 20 | S3 | 149 | zu + infinitivo (verstehen/finden/erreichen, für + persona |
| ☐ | lun 01/02/27 | 21 | S1 | 128 | el pasado compuesto (Perfekt) afirmativo |
| ☐ | mié 03/02/27 | 21 | S2 | 106 | el pasado compuesto (Perfekt) negativo (nicht/kein/nichts/ |
| ☐ | vie 05/02/27 | 21 | S3 | 125 | el pasado compuesto (Perfekt) interrogativo (wann/wie lang |
| ☐ | lun 08/02/27 | 22 | S1 | 116 | el pasado compuesto (Perfekt) con sein — afirmativo (gewes |
| ☐ | mié 10/02/27 | 22 | S2 | 135 | el pasado compuesto (Perfekt) con sein — negativo |
| ☐ | vie 12/02/27 | 22 | S3 | 110 | el pasado compuesto (Perfekt) con sein — interrogativo (wo |
| ☐ | lun 15/02/27 | 23 | S1 | 126 | sagen + fragen/bitten (imperativo, futuro, Perfekt, subord |
| ☐ | mié 17/02/27 | 23 | S2 | 109 | gefallen (gustar) + besser gefallen, welcher/welche/welche |
| ☐ | vie 19/02/27 | 23 | S3 | 121 | erklären + zeigen (dativo+acusativo, man, ob/wo/wofür) |
| ☐ | lun 22/02/27 | 24 | S1 | 113 | gefallen + möchten + der/die/das andere (gut/besser finden |
| ☐ | mié 24/02/27 | 24 | S2 | 113 | anfangen + aufhören (separables; presente/Perfekt/interrog |
| ☐ | vie 26/02/27 | 24 | S3 | 115 | acabar de + infinitivo (gerade + Perfekt): sprechen/anrufe |
| ☐ | lun 01/03/27 | 25 | S1 | 135 | wieder / noch mal — volver a hacer algo (presente y Perfek |
| ☐ | mié 03/03/27 | 25 | S2 | 122 | laufen / rennen / zu Fuß gehen — andar, correr, ir a pie ( |
| ☐ | vie 05/03/27 | 25 | S3 | 167 | brauchen — necesitar / tardar (presente y Perfekt; um...zu |
| ☐ | lun 08/03/27 | 26 | S1 | 134 | werden — volverse / convertirse / ponerse / llegar a ser ( |
| ☐ | mié 10/03/27 | 26 | S2 | 135 | davor / danach / währenddessen / während / bevor / nachdem |
| 🔴 | vie 12/03/27 | 26 | S3 | 145 | Konjunktiv II — condicional irreal (sein→wäre, haben→hätte |
| ☐ | lun 15/03/27 | 27 | S1 | 173 | wegen / trotz / außer (causales y concesivas) |
| ☐ | mié 17/03/27 | 27 | S2 | 157 | das Passiv (la voz pasiva) |
| 🔴 | vie 19/03/27 | 27 | S3 | 157 | Konjunktiv II (condicional irreal) |
| ☐ | lun 22/03/27 | 28 | S1 | 169 | lassen (dejar/permitir) |
| 🔴 | mié 24/03/27 | 28 | S2 | 163 | Konjunktiv II + gerne (deseos: me gustaría) |
| ☐ | vie 26/03/27 | 28 | S3 | 174 | um... zu / damit (subordinadas finales) |
| ☐ | lun 29/03/27 | 29 | S1 | 135 | oraciones relativas (der/die/das, nominativo y acusativo) |
| ☐ | mié 31/03/27 | 29 | S2 | 146 | relativas con preposición (in/für/auf/über/an/ohne + den/d |
| 🔴 | vie 02/04/27 | 29 | S3 | 169 | Konjunktiv II con wenn... nicht (condicional irreal negati |
| ☐ | lun 05/04/27 | 30 | S1 | 127 | oraciones relativas en dativo (dem/der/denen) |
| ☐ | mié 07/04/27 | 30 | S2 | 164 | relativas en dativo con preposición (bei/von/an/aus/auf/vo |
| 🔴 | vie 09/04/27 | 30 | S3 | 165 | condicionales irreales en interrogativo (Was wäre, wenn... |
| ☐ | lun 12/04/27 | 31 | S1 | 134 | indefinidos con irgend- (irgendwie/wo/wann/etwas/ein/welch |
| ☐ | mié 14/04/27 | 31 | S2 | 220 | lieber + verbos (preferir) |
| ☐ | vie 16/04/27 | 31 | S3 | 166 | lieber (imperativo) + am liebsten (superlativo: me encanta |
| ☐ | lun 19/04/27 | 32 | S1 | 174 | bitten / sich kümmern / sich bewerben + um (darum) |
| ☐ | mié 21/04/27 | 32 | S2 | 167 | warten / Lust haben / sich vorbereiten + auf (darauf) |
| ☐ | vie 23/04/27 | 32 | S3 | 134 | ankommen (depender) / sich freuen / antworten + auf |
| ☐ | lun 26/04/27 | 33 | S1 | 143 | hoffen / erwarten |
| ☐ | mar 27/04/27 | 33 | S2 | 149 | gehen um / es geht darum |
| 🔴 | mié 28/04/27 | 33 | S3 | 157 | el pluscuamperfecto |
| ☐ | jue 29/04/27 | 34 | S1 | 116 | was / wer / wie |
| ☐ | vie 30/04/27 | 34 | S2 | 114 | wo / wann / warum |
| ☐ | sáb 01/05/27 | 34 | S3 | 114 | woher / wohin / wie viel |
| ☐ | lun 03/05/27 | 35 | S1 | 115 | wen / wem / was für ein |
| ☐ | mar 04/05/27 | 35 | S2 | 112 | welcher / wie + Adjektiv / wie lange |
| ☐ | mié 05/05/27 | 35 | S3 | 116 | wo(r) + Präposition |
| ☐ | jue 06/05/27 | 36 | S1 | 112 | Verben mit nach- |
| ☐ | vie 07/05/27 | 36 | S2 | 112 | Verben mit vor- |
| ☐ | sáb 08/05/27 | 36 | S3 | 112 | Verben mit auf- |
| ☐ | lun 10/05/27 | 37 | S1 | 112 | Verben mit schauen |
| ☐ | mar 11/05/27 | 37 | S2 | 112 | Einsteigen, aussteigen und umsteigen |
| ☐ | mié 12/05/27 | 37 | S3 | 112 | Kleidung – anziehen, ausziehen, umziehen und anhaben |
| ☐ | jue 13/05/27 | 38 | S1 | 112 | Untrennbare Verben mit über- |
| ☐ | vie 14/05/27 | 38 | S2 | 112 | Untrennbare Verben mit ver- |
| ☐ | sáb 15/05/27 | 38 | S3 | 112 | Untrennbare Verben mit unter- und hinter- |
| ☐ | lun 17/05/27 | 39 | S1 | 112 | Sowohl ... als auch und sowie |
| ☐ | mar 18/05/27 | 39 | S2 | 112 | Weder ... noch |
| ☐ | mié 19/05/27 | 39 | S3 | 112 | Entweder ... oder |
| 🔴 | jue 20/05/27 | 40 | S1 | 112 | El Konjunktiv II pluscuamperfecto |
| 🔴 | vie 21/05/27 | 40 | S2 | 112 | Oraciones condicionales irreales en el pasado |
| 🔴 | sáb 22/05/27 | 40 | S3 | 112 | El Konjunktiv II pluscuamperfecto de los verbos modales |
| ☐ | lun 24/05/27 | 41 | S1 | 112 | Je ... desto y je ... umso |
| ☐ | mar 25/05/27 | 41 | S2 | 112 | Die meisten, das Meiste, einige y manche |
| 🔴 | mié 26/05/27 | 41 | S3 | 112 | El superlativo con am |
| ☐ | jue 27/05/27 | 42 | S1 | 112 | Oraciones causales y consecutivas |
| 🔴 | vie 28/05/27 | 42 | S2 | 112 | El futuro con können y müssen |
| ☐ | sáb 29/05/27 | 42 | S3 | 112 | Usos del verbo tun |
| 🔴 | lun 31/05/27 | 43 | S1 | 112 | Fallen y sus preposiciones y prefijos |
| ☐ | mar 01/06/27 | 43 | S2 | 112 | Einfallen, auffallen, durchfallen, schwerfallen y leichtfa |
| ☐ | mié 02/06/27 | 43 | S3 | 112 | Expresiones idiomáticas con fallen |
| ☐ | jue 03/06/27 | 44 | S1 | 112 | halten — sujetar, parar, durar y opinar |
| ☐ | vie 04/06/27 | 44 | S2 | 112 | Verbos separables derivados de halten |
| ☐ | sáb 05/06/27 | 44 | S3 | 112 | halten — mantener y mantenerse |
| ☐ | lun 07/06/27 | 45 | S1 | 112 | El verbo holen y sus usos |
| ☐ | mar 08/06/27 | 45 | S2 | 112 | Verbos derivados de holen |
| ☐ | mié 09/06/27 | 45 | S3 | 112 | lieben, hassen y nicht leiden können |
| ☐ | jue 10/06/27 | 46 | S1 | 112 | noch ein, noch etwas, noch mehr y noch jemand |
| ☐ | vie 11/06/27 | 46 | S2 | 112 | Expresiones con auch immer |
| ☐ | sáb 12/06/27 | 46 | S3 | 112 | egal y unabhängig davon |
| ☐ | lun 14/06/27 | 47 | S1 | 112 | Suposiciones con werden y müssen |
| ☐ | mar 15/06/27 | 47 | S2 | 112 | statt, stattdessen y anstelle |
| ☐ | mié 16/06/27 | 47 | S3 | 112 | Expresiones para referirse a un asunto |
| ☐ | jue 17/06/27 | 48 | S1 | 112 | sobald, solange, soviel y soweit |
| 🔴 | vie 18/06/27 | 48 | S2 | 112 | ändern, verändern y sus formas reflexivas |
| ☐ | sáb 19/06/27 | 48 | S3 | 112 | Unterschied, unterscheiden y verschieden |
| ☐ | lun 21/06/27 | 49 | S1 | 112 | nämlich, beziehungsweise, eigentlich, und zwar, doch y als |
| ☐ | mar 22/06/27 | 49 | S2 | 112 | los usos de ausmachen |
| ☐ | mié 23/06/27 | 49 | S3 | 112 | ausrichten, sagen y bestellen |
| ☐ | jue 24/06/27 | 50 | S1 | 112 | bereit y sus verbos compuestos |
| ☐ | vie 25/06/27 | 50 | S2 | 112 | formas de expresar cuánto queda |
| ☐ | sáb 26/06/27 | 50 | S3 | 112 | saludos, bienvenidas y despedidas |
