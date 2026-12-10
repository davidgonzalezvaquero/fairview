# Revisión de UI y propuesta de sistema visual — 2026-12-10

Revisión de todas las pantallas de Fairview en `david-dev` (Jira `one-atlas-aklz`), comparadas con los wireframes v1 ([`wireframes/`](wireframes/README.md)) y v2 ([`wireframes/v2/`](wireframes/v2/README.md)) y contrastadas con la [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n), `DECISIONS.md` y `PENDIENTE.md`.

- **Cómo:** Playwright a 1440 px y 800 px, en solo lectura. No se guardó, lanzó ni respondió nada. En el wizard se llegó hasta Questions y se generaron sugerencias de Rovo una vez; se salió con `Cancel`.
- **Versión:** primera pasada sobre lo desplegado (sin tunnel); la verificación de los arreglos, con `forge tunnel` y el código del commit `4158986`.
- **Capturas:** [`images/revision-ui-2026-12-10/`](images/revision-ui-2026-12-10/).
- **Lo que dice la Definición sobre el diseño:** cada imagen de referencia es *«for inspiration only. The final design doesn't need to match it exactly: follow the rules and acceptance criteria on this page and the Atlassian Design System»*. El diseño puntúa un 20 % en el concurso (*Judging criteria*). Hay margen para mejorar el aspecto sin salirse de la Definición.

---

## 1. Corregido en el commit `4158986`

| # | Problema | Arreglo | Comprobado |
| --- | --- | --- | --- |
| 1 | Al abrir la app o cambiar de sección, de 10 a 30 s en blanco con un spinner de 16 px arriba a la izquierda que parecía un píxel suelto ([captura](images/revision-ui-2026-12-10/13-carga-en-blanco.png)). | `components/PageLoading.tsx`: spinner `large` centrado en un área de 240 px. Se usa en las 12 esperas de página completa. | Sí, en el tunnel |
| 2 | Barra de scroll vertical dentro de tablas que caben enteras (`Teams over time`, `Projects and clients`); la leyenda quedaba cortada ([antes](images/revision-ui-2026-12-10/02-teams-antes.png) · [después](images/revision-ui-2026-12-10/03-teams-despues.png)). | `ScrollArea`: `overflowX: auto` hacía `overflowY: auto` por regla CSS; ahora `overflowY: hidden`. | Sí |
| 3 | El formulario de respuesta y el detalle de `My results` no cambiaban la URL: Atrás del navegador salía de la sección y no se podían enlazar. | Rutas `/pending-reviews/<assignmentId>` y `/my-results/<reviewId>`. Al volver a My results se enfoca la fila de la que se venía. El backend ya solo abre un formulario a su evaluador (`loadOpenAssignment.ts`), así que el enlace no sirve a nadie más (D-03). El borrador se guarda al desmontar, así que Atrás no pierde respuestas. | Sí, ida y Atrás en las dos |
| 4 | Tarjetas plegables: botón sin nombre accesible en algunas y un carácter `▾` de 8 px como icono. | El botón va dentro del `h2` (patrón *disclosure*), con los chevrons de ADS y área de 32 px. | Sí: los cuatro botones de Insights tienen nombre |

Pendiente: la seguridad del punto 3 no ha pasado por el subagente `security`. El razonamiento está arriba; conviene confirmarlo antes de desplegar.

---

## 2. Pantalla por pantalla

Leyenda: 🔴 fallo · 🟡 diferencia con wireframe o Definición · ⚪ detalle · ✅ bien.

### 2.1 Insights (general) — [captura](images/revision-ui-2026-12-10/01-insights-general.png) · wireframe v2 `06-insights-across-reviews.png`

- 🟡 Los números de los KPI usan `Text size="large"` (16 px); en v2 son unos 32 px y son lo que más pesa en la pantalla. `KpiTrendCard.tsx:44`, `KpiCard.tsx:18`.
- 🟡 Los filtros están debajo del título; en v2, a la derecha del título.
- 🟡 Las 5 competencias se reparten 4+1 a 1440 px: la rejilla usa `minmax(200px, 1fr)` (`CompetencyTrend.tsx:20`). En v2 van en una sola fila.
- 🟡 `Ratings with evidence`: Q2 y Q3 al 0 % no tienen barra ni etiqueta, y la tarjeta queda más baja que la de Themes, con un hueco debajo.
- ✅ Frases bajo los KPI: no es un fallo. Se probaron y se quitaron a propósito (DECISIONS, 2026-12-10, «frases de resumen de Rovo en Insights»).

### 2.2 Performance reviews (lista) — [captura](images/revision-ui-2026-12-10/04-reviews-list.png) · wireframe `01-reviews-list.png`

- 🟡 La barra de progreso ocupa toda la columna, con el % debajo y en verde oliva; en v1 es una barra corta, en azul, con el % al lado.
- 🟡 La etiqueta `Sample` va debajo del nombre y hace las filas más altas; las fechas largas se parten en dos líneas.
- ⚪ Los nombres de review y las migas de pan son `button`, no enlaces: no se pueden abrir en otra pestaña. La miga de la página actual se puede pulsar.
- ⚪ La cabecera de la columna de acciones (`…`) no tiene nombre accesible.
- ✅ Orden Draft → Open → Closed, como pide la Definición.

### 2.3 Detalle Draft · People — [captura](images/revision-ui-2026-12-10/05-draft-people.png) · wireframe `03-review-detail-draft.png`

- 🟡 **Faltan los 4 KPI a cero.** La Definición dice: *«People: 4 KPIs at zero (Reviews completed, Self-reviews 0/N, Peer reviews 0/M, Ratings with evidence)»*. También lo pide `SPECIFICATION.md` FV1-08. No encuentro ninguna decisión que los quite.
- 🟡 **Aviso en cada fila** (`Only 2 peers. Peer results will stay hidden.`). La Definición dice *«No alerts»* en People de Draft. Con equipos pequeños el aviso es útil, pero contradice la fuente → decisión del usuario (§6).
- ⚪ Las etiquetas de los compañeros son cuadradas y la × para quitarlos mide unos 10 px; en v1 son *chips* redondeados.
- ✅ Sin `Share` y con `Delete` en Draft: decisión de Propuestas 03 (`PENDIENTE.md` §3).

### 2.4 Detalle Closed · Insights — [captura](images/revision-ui-2026-12-10/06-closed-insights.png), [gráficos](images/revision-ui-2026-12-10/07-closed-charts.png) · wireframe v2 `06-review-insights-closed.png`

- 🟡 `Ratings by user` va antes de los gráficos; en v2, después.
- 🟡 La ordenación se hace con un `Select` y un botón `Ascending`; en v2 son cabeceras de columna ordenables (`Gap ↓`).
- 🟡 La distribución deja etiquetas `0` sueltas sobre barras de altura cero.
- 🟡 Temas de Rovo: tarjeta morada dentro de otra tarjeta, con doble borde.
- ⚪ En `Projects and clients`, la columna Signal dice `None`; v2 usa `—`.

### 2.5 Pending reviews y formulario — [captura](images/revision-ui-2026-12-10/08-answer-form.png) · wireframes `06-my-reviews.png`, `07-peer-answer-form.png`

- ✅ Coinciden con los wireframes y aguantan bien a 800 px.
- ⚪ Las etiquetas de contexto (`Anonymous to Kevin`, `Due Jan 9`) usan tags cuadrados de texto pequeño; v1 usa píldoras.

### 2.6 My results — [captura](images/revision-ui-2026-12-10/09-my-result.png)

- ✅ Cumple la Definición (KPIs, barras Self vs Peers por pregunta).
- ⚪ Las barras no muestran la escala 0–5, y el botón `View` de la tabla flota en medio de la columna.

### 2.7 Settings

- ✅ Bien. ⚪ El botón de vaciar el selector de grupos permite dejar la app sin HR admins hasta que se guarda; no lo he probado.

### 2.8 Wizard — [Details](images/revision-ui-2026-12-10/10-wizard-details.png) · [Questions](images/revision-ui-2026-12-10/11-wizard-questions.png) · [Rovo](images/revision-ui-2026-12-10/12-wizard-rovo.png) · wireframe `02-new-review-wizard.png`

- 🟡 Usa los campos de fecha nativos del navegador: muestran `01/01/2027` según el idioma del sistema. La convención ADS es `DatePicker`, con `Jan 1, 2027` como en el wireframe.
- 🟡 Falta la línea que une los pasos del *stepper*.
- 🟡 En Review window falta `Invitations are emailed when you launch` del wireframe. Correcto según D-01 (no se envían correos): el wireframe es el que está desfasado.
- ⚪ People: la rejilla de equipos hace scroll dentro de su caja y corta tarjetas a media altura; los iconos de equipo usan colores aleatorios.

---

## 3. Paso Questions y el chat de Rovo (D-21)

**Sí, llegué hasta Questions** con el equipo `Fairview Demo Team` y generé 8 sugerencias.

### Lo que funciona

- La lógica: el brief, la elección de cuántas sugerencias, marcar las que quieres, añadir o reemplazar con confirmación y el límite de 5 cambios.
- Rovo nunca puntúa, y el panel lo deja claro.

### Lo que no me convence del diseño de chat

1. **Es un chat a medias.** Solo hay burbujas del usuario (el brief y los cambios). Rovo no "contesta" en el hilo: su respuesta es una rejilla de tarjetas que sustituye a la anterior. Se mezclan dos metáforas, conversación y formulario de resultados, y ninguna está completa.
2. **Tapa lo importante.** Con 8 sugerencias, el bloque rosa mide más de 1.000 px y empuja la lista real de preguntas, que es lo que se guarda, fuera de la pantalla. Hay dos listas de preguntas con dos estilos distintos: tarjetas en rejilla y filas.
3. **Es lo que más "huele a IA" de la app.** Fondo `discovery` rosa-violeta en todo el bloque, borde violeta, lozenge `by Rovo`, burbujas de chat y spinner con «Rovo is drafting questions…». Encima, la espera fue de unos 45 s solo con un spinner: la guía de UX desaconseja spinners de más de 10 s sin progreso.
4. **Acciones de fila ruidosas.** `Move up · Move down · Edit · Remove` como cuatro botones de texto en cada fila compiten con el texto de la pregunta.

### Propuesta (misma funcionalidad, sin cambiar D-21)

- **La lista de preguntas manda.** Va primero y ocupa el panel. Las filas son compactas: asa para arrastrar, número, texto, competencia en gris, y a la derecha un botón `Edit` y un menú `…` (Move up, Move down, Remove).
- **Rovo como ayuda lateral, no como bloque encima.** Un botón secundario `Suggest questions` (icono de Rovo + texto) abre una columna a la derecha. Es el mismo patrón que el panel de evidencias del formulario de respuesta, así que la app repite un solo patrón para «Rovo sugiere, tú eliges».
- **Sin hilo de chat.** El brief queda arriba como texto editable, y los cambios como *chips* rápidos (`More about collaboration`, `Shorter`, `Fewer about delivery`) más un campo libre `Ask for changes`. El contador `2 of 5 changes used` va debajo, en gris.
- **Sugerencias con el mismo componente de fila** que la lista, con un `Add` por fila y `Add all selected` abajo. Al añadir, la fila aparece en la lista con un resaltado de 1 s.
- **Espera con estructura.** Esqueletos de 3 filas en lugar del spinner y, si se puede, mostrar las preguntas según llegan.
- **El violeta, solo en el icono de Rovo y en la etiqueta `Suggested by Rovo`.** Fondo blanco y borde neutro. Esto **choca con la decisión del 2026-12-05** («los contenedores de Rovo usan los tokens de IA de ADS») → decisión del usuario (§6).

---

## 4. Propuesta de sistema visual: moderno, sobrio y el mismo en toda la app

### 4.1 Dirección

Estilo **«Swiss / minimal» de herramienta interna**, el que recomienda la base de la skill `ui-ux-pro-max` para «B2B SaaS HR internal tool»: superficies neutras, bordes de 1 px, jerarquía tipográfica clara, densidad media y color solo cuando significa algo. De esa recomendación se usa el patrón (*app shell* + franja de KPIs + tabla + panel de detalle) y se descartan su paleta y su fuente: en Forge mandan los tokens de ADS y la paleta de marca de `DECISIONS.md`.

**Qué hace que una app parezca "hecha con IA"**, y qué propongo en su lugar:

| Señal | Dónde está hoy | Propuesta |
| --- | --- | --- |
| Bloques con fondo degradado o violeta | Panel de preguntas, temas de Rovo (doble caja) | Fondo blanco; violeta solo en el icono y en la etiqueta |
| Destellos (✦) en cada título | Themes over time, Recurring themes | Solo en la etiqueta `Suggested by Rovo` |
| Burbujas de chat | Wizard Questions | Brief + chips de cambio |
| Lozenge `by Rovo` en cada bloque | Varias tarjetas | Pie único: `Generated by Rovo · may contain mistakes` (ya existe) |
| Spinners largos sin estructura | Carga de página, Rovo | Esqueletos con la forma del contenido |
| Muchas cajas dentro de cajas | Temas, gráficos de competencia | Un nivel de tarjeta; dentro, separadores |

### 4.2 Inconsistencias medidas en el código

| Qué | Hoy | Debería ser |
| --- | --- | --- |
| Títulos de sección (`h2`) | 4 tamaños: `large`, `medium` ×6, `small`, `xsmall` ×4 | Uno: `h2 small` dentro de `SectionCard` |
| Texto pequeño | 71 usos de `Text size="small"`: casi toda la app se lee a 12 px | Cuerpo a 14 px (`medium`); `small` solo para metadatos |
| Tarjetas KPI | 2 componentes (`KpiCard`, `KpiTrendCard`) y 4 envoltorios con tamaños distintos | Un `KpiTile` |
| Tags | Etiquetas cuadradas para estado de tarea, `Sample`, chips de compañeros y contexto del formulario | `Lozenge` solo para estado; `Tag` redondeado para personas; texto gris para metadatos |
| Cabecera de página | Lista: título y acción a la derecha · Insights: filtros debajo · Detalle: migas, lozenge y acciones | Un `PageHeader` común |
| Navegación | Nombres y migas como `button` | Enlaces reales (`href` + `push`) |

### 4.3 Reglas del sistema (todo con tokens ADS)

- **Tipografía.** `h1` page `large` · `h2` sección `small` · `h3` subsección `xsmall`. Cuerpo `Text` medium (14 px). Metadatos `small` + `color.text.subtle`. Las cifras de KPI van con `font.heading.large` y `font-variant-numeric: tabular-nums`, como todos los números de tablas y gráficos.
- **Espaciado.** Página `space.400` (32 px) · entre secciones `space.300` (24) · dentro de una tarjeta `space.200` (16) · entre filas `space.150` (12). Una sola rejilla de 12 columnas para el ancho de contenido.
- **Superficies.** Página blanca (decisión del 2026-12-08) · tarjetas con `color.border` de 1 px, `radius.large` y sin sombra · un solo nivel de tarjeta.
- **Color.** Neutros para todo; azul Jira solo para acciones y enlaces; paleta de marca solo en gráficos (Self ámbar, Peers teal, Rovo violeta en el icono); lozenges con sus apariencias ADS (`default`, `inprogress`, `success`).
- **Tablas.** Todas con `DataTable`: filas de 48 px, cabecera en `small` subtle, números alineados a la derecha, nombre como enlace, estado como lozenge en una columna fija, acciones en `…` a la derecha y orden por cabecera cuando haya orden.
- **Estados.** Carga: esqueleto con la forma del contenido (KPIs, filas de tabla); `PageLoading` solo si no se conoce la forma. Vacío: un `EmptyState` común (ilustración de marca, título y acción). Error: `SectionMessage` dentro de la sección que falla, no de toda la página.
- **Movimiento.** Hover y focus de 150 ms; un resaltado breve al añadir o mover una fila; sin animaciones decorativas; respetar `prefers-reduced-motion`.

### 4.4 Componentes comunes que propongo crear o unificar

`PageHeader` (migas, título, línea de metadatos, acciones y filtros a la derecha) · `SectionCard` (ya existe como `CollapsibleCard`; un solo tamaño de título) · `KpiTile` (etiqueta, valor grande, variación, mini barras opcionales) · `KpiStrip` (4 columnas que pasan a 2 en pantallas estrechas) · `DataTable` con orden por cabecera · `PersonCell` (avatar, nombre, equipo) · `StatusLozenge` (ya existe) · `EmptyState` · `Skeleton` para KPIs y filas · `RovoLabel` (icono + `Suggested by Rovo`) · `SuggestionPanel` (columna derecha que comparten las evidencias y las preguntas).

### 4.5 Cómo quedaría cada pantalla

- **Insights general y de review:** `PageHeader` con filtros a la derecha · `KpiStrip` con cifras de 28–32 px · gráficos en `SectionCard` de un solo nivel · competencias en una fila de 5 (rejilla `repeat(5, 1fr)` desde 1200 px) · temas de Rovo como lista con separadores, sin caja violeta.
- **Lista de reviews:** tabla compacta · barra de progreso corta (80 px) con el % al lado · `Sample` como lozenge en línea · nombre como enlace.
- **Detalle Draft:** `KpiStrip` a cero (Definición) · peers como `Tag` redondeados con × de 24 px.
- **Wizard:** `DatePicker` de ADS · *stepper* con línea de unión · Questions según §3.
- **Formulario y My results:** ya están cerca; solo se unifican etiquetas y KPIs.

### 4.6 Rendimiento percibido

- El bundle pesa **1,6 MB (461 KB comprimido)**: dividirlo por sección con `React.lazy` reduce la primera carga.
- Al volver a una lista se vuelve a pedir todo (unos 5 s): una caché en memoria de la última respuesta (*stale-while-revalidate*) haría la vuelta inmediata.
- Lista de reviews: más de 20 s incluso con tunnel. Conviene medir el resolver; puede estar haciendo consultas de más.

---

## 5. Plan propuesto por fases

1. **Base común, sin cambio visible grande:** `PageHeader`, `KpiTile`/`KpiStrip`, escala de títulos y de texto, enlaces reales. Toca casi todas las pantallas, pero cada cambio es pequeño.
2. **Insights:** cifras grandes, filtros a la derecha, 5 competencias en fila, barras a 0 %, temas sin doble caja, orden por cabecera.
3. **Wizard:** `DatePicker`, *stepper* y rediseño de Questions (§3).
4. **Draft People:** KPIs a cero y chips, según lo que se decida en §6.
5. **Rendimiento:** esqueletos, `React.lazy` y caché de listas.

Cada fase se valida con `npm run validate`, `forge lint` y una revisión en el navegador a 1440 y 800 px.

---

## 6. Decisiones (todas aceptadas por el usuario el 2026-12-10)

Maqueta: [Fairview — propuesta visual](https://claude.ai/artifact/VQ18LmFM9makXff2ARRZk4). Registro en `DECISIONS.md`, «Sistema visual común».

| # | Pregunta | Qué dice la fuente | Propuesta |
| --- | --- | --- | --- |
| P-1 | ¿Se quitan los contenedores violetas de Rovo y se deja el violeta solo en el icono y la etiqueta? | DECISIONS 2026-12-05: «los contenedores de Rovo usan los tokens de IA de ADS». La Definición no dice nada del color. | Sí: es la mayor señal de "app hecha con IA" |
| P-2 | ¿Rediseño del paso Questions según §3 (lista primero, Rovo en columna lateral, sin chat)? | D-21 describe el comportamiento, no la forma. | Sí; mismo comportamiento |
| P-3 | ¿Se añaden los 4 KPI a cero en People de una Draft? | Definición, *Draft*: «4 KPIs at zero…». SPECIFICATION FV1-08. | Sí, con `KpiStrip` |
| P-4 | ¿Se mantiene el aviso `Only N peers…` en Draft? | Definición, *Draft*: «No alerts». | Mantenerlo, más discreto (icono + tooltip), y anotar la desviación en `PENDIENTE.md` §3 |
| P-5 | ¿`DatePicker` de ADS en el wizard? | Definición: «follow … the Atlassian Design System». | Sí |
| P-6 | ¿Se aplica el sistema visual de §4 a toda la app, por fases? | Definición: las imágenes son inspiración; manda ADS. | Sí, empezando por la fase 1 |
