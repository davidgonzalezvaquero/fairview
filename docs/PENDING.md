# Qué falta por completar — revisión del 2026-12-08

Revisión de la rama `feat/fairview-mvp` en `32d3baf`, contrastada con:

- La [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) (live doc, versión del 2026-12-04) y sus comentarios.
- [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (live doc, versión del 2026-12-05), bloques 01–10.
- El código, con búsquedas de los textos y las reglas de cada bloque, y `npm run validate` + `forge lint`.

Sustituye a la revisión del 2026-12-02. Lo que esa revisión daba por hecho y sigue igual no se repite aquí; está en [SLICES.md](SLICES.md).

Estado general:

- Están todas las pantallas de la Definición, incluidas las NICE TO HAVE, y los bloques 01–10 de Propuestas de mejora.
- `npm run validate` pasa con 84 suites y 756 tests. `forge lint` no da avisos.
- Lo que queda es sobre todo **entrega**, **verificar en el site**, **una duda nueva de anonimato** y **anotar las desviaciones en Confluence**.

Leyenda: 🔴 bloquea la entrega o la demo · 🟠 importante · 🟡 menor · ✅ hecho en esta revisión.

---

## 1. Entrega del concurso (22-dic, 12:00 PST)

| | Pendiente | Detalle |
| --- | --- | --- |
| 🔴 | **Datos semilla** (D-07) | Sin crear. Sin ellos, el panel *Suggested by Rovo* sale vacío (`No suggestions found.`) y lo principal de la app no luce. La Definición los exige en la definición de terminado: «funciona con los datos semilla». Decidido (2026-12-08): datos de ejemplo dentro de la app desde `Settings` (opción B); diseño y preguntas abiertas en [DECISIONS.md](DECISIONS.md), «D-07 — Datos de ejemplo dentro de la app». |
| 🔴 | **Consulta persistida de equipos en otro site** (D-06) | `teamworkGraphTeamDirectory.ts` fija una `queryKey` registrada para esta app en `one-atlas-aklz`. `saveReviewWithPeople.ts` llama a `listTeams()` sin alternativa: si falla en `production` o en el site del jurado, no se puede guardar ninguna review. Probar en un site limpio y, si falla, decidir una alternativa o al menos un error claro. **2026-12-09:** tras reinstalar en `one-atlas-aklz` (`david-dev`), `listTeams` falló unos 30 min (08:23–08:53 UTC) con `DataFetchingException` 503 en el wizard y en Sample data; el wizard se recuperó (y guardó en caché la primera lectura buena), pero Sample data siguió fallando con `TWG_atlassianTeamMembers_DataFetchingException_503`: algunas de las 10 lecturas de miembros en paralelo fallan de forma intermitente. Los errores de Teamwork Graph se registran ahora con campo, tipo y status, nunca con el mensaje, y `retryTeamworkGraph.ts` reintenta también los 502/503/504. Riesgo: con 23 equipos y todos los reintentos agotados, el peor caso se acerca a los 25 s del resolver. |
| 🔴 | **HR admin en una instalación limpia** (D-06) | Sin grupo guardado, es HR admin quien tiene `ADMINISTER`. Falta comprobar que `mypermissions` funciona en un site nuevo; si falla, nadie es HR admin. |
| 🔴 | **Enlace de instalación** | `forge deploy -e production`, distribución en la consola de Forge y prueba del enlace en un site limpio, aceptando los scopes `read:graph:*` y `llm`. Necesita confirmación del usuario antes de desplegar. |
| 🟠 | **Señales de colaboración fallan con `Fairview Demo Team`** | 2026-12-10, `david-dev`: `Add` de Sample data con ese equipo, solo o junto a otros, da «Sample data couldn't be added» porque falla `reading signals` en menos de 0,5 s. El log solo dice `Error`. Probablemente lanza `collaboratorsGateway.ts`: un `accountId` que no pasa `assertAccountId`, o la consulta de objetivos (`goalSignals.ts`) que no responde `ok`. Una persona problemática tumba toda la carga, y podría pasar lo mismo al guardar una Draft real con ese equipo. Por hacer: registrar un código seguro del error, sin mensaje ni ids, y decidir si una persona sin señales debe quedar con señales a 0 en lugar de fallar. Otros equipos (`AWS Support`, `Legal`, `Marketing`, `People Services`) cargan bien. **2026-12-13:** guardar una Draft con los tres equipos `Fairview Demo Team` funcionó; `Add` de Sample data no se ha repetido. |
| 🟠 | **Reinstalación desde cero y ensayo** | `david-dev` tiene reviews de prueba con nombres repetidos que saldrían en el vídeo. No borrar datos de `david-dev` antes de la reinstalación final. |
| 🟡 | **Vídeo < 5 min** | Lo hace un compañero sobre [DEMO.md](DEMO.md). |

## 2. Comentario nuevo en la Definición sin trasladar al código

**Anonimato de los peers asignados.** En el hilo de la imagen 03, Elena respondió el 2026-12-04:

> «Confirmo que el PM y la persona de HHRR deberían ver los nombres de los peers. Después, las encuestas rellenas sí deberían ser anónimas.»

- **Qué hace hoy la app (D-12):**
  - HR admin ve los nombres de los compañeros asignados solo en Draft.
  - En Open y Closed solo ve el recuento `x of 3`.
  - El manager no ve nunca quién evalúa a su gente: no ve las Draft y en Open y Closed no hay nombres.
- **Qué no queda claro:**
  - Si «PM» es el manager de la persona.
  - Si los nombres deben verse también en Open y Closed.
  - Si el manager debe verlos.
- **Propuesta:** preguntarlo en el mismo hilo antes de tocar nada. Si cambia, hay que revisar D-12, el DTO `ReviewPersonView` (hoy sin `peers` fuera de Draft) y los textos de `Review rules` (D-11: «`Peer A/B/C`, nunca con nombre»). Las respuestas seguirían siendo `Peer A/B/C` y nada podría relacionar un nombre con una etiqueta.

## 3. Desviaciones de la Definición sin anotar en Confluence

Se arrastra desde el 30-nov. La Definición sigue describiendo lo original en estos puntos:

| Definición | Implementado | Decisión |
| --- | --- | --- |
| 04 Fechas y 06 Draft: «al lanzar se envían las invitaciones» | Sin invitaciones; las tareas aparecen en `Pending reviews` con su número en el menú | D-01 |
| 03 Roles: manager = «campo manager de cada persona» | HR lo elige a mano en People de una Draft; se puede quitar y nunca es compañero de esa persona | D-04 |
| 03 Roles: HR admin = grupo configurado | Pantalla `Settings`, solo para administradores de Jira; por defecto, quien tiene `ADMINISTER` | D-06 |
| 06 Respuestas de una persona: comentarios «con evidencias clicables» | En compañeros, solo cuántas respuestas llevan evidencia: un enlace concreto puede delatar al autor | D-03, D-19 |
| 06 Insights: mapa de calor «por proyecto o cliente» | Solo proyecto Jira; la sección se llama `Projects and clients` | D-13 |
| 06 Insights: calibración de evaluadores | Solo participación por equipo de quien evalúa y solo en Closed (ya anotado en la Definición) | D-14 |
| 06 Detalle: botón `Share` en la cabecera | Quitado; en su sitio, `Delete` para Draft | Propuestas 03 |
| 05 Navegación: Insights · Reviews · Me > My reviews | `Pending reviews` y `My results` arriba, y el grupo Admin (`Insights`, `Performance reviews`, `Settings`) | Propuestas 01 |
| 06 My results: Summary by Rovo | Sin `Context`, que sale de notas de compañeros | D-19 |
| 08 Arquitectura: app de página completa | `global:ui` con menú nativo | D-20 |
| 06 Draft, People: «No alerts» | Icono pequeño con tooltip en las filas con menos de 3 compañeros (`Only N peers. Peer results will stay hidden.`) | Sistema visual común, P-4 |
| 06 Draft, People: «4 KPIs at zero» | Sin KPIs; solo la línea `N users · N peer reviews` | Improvements v2 §06 |

Propuesta: añadir al final de la Definición un apartado «Decisiones de implementación» con una línea por cada una. También están abiertas las mejoras a la Definición D1–D19 de [IMPROVEMENTS.md](IMPROVEMENTS.md) §1.

## 4. Propuestas de mejora sin hacer

| | Bloque | Falta |
| --- | --- | --- |
| 🟡 | 01 | El número de pendientes sale como `Pending reviews (N)` en el texto del menú nativo de Jira, no con un *Badge* de ADS. Sin confirmar en pantalla. |
| 🟡 | 10 | «El logo funciona como leyenda de todos los gráficos»: hoy son los mismos colores en logo y leyendas, sin dibujar el logo. El nombre *fairview* en Outfit SemiBold minúsculas no se usa; el título lo pinta Jira desde el manifest. Pendiente de confirmar con el usuario. |
| 🟡 | Imágenes v2 | No están en el texto de la página y el backend no envía sus datos: frase de lectura en los KPIs de Insights generales, `Biggest gap in…`, variación en la cabecera de cada competencia (`3.0 ↑ 0.1`), píldora `Hidden · 2 of 3`, contador junto a `Ratings by user` y foto real en `Ratings by user`. Las menciones de cada tema por periodo no se harán (D-03, D-18). |
| 🟡 | 06 | Los tooltips de los gráficos solo se abren con el ratón. Con teclado y lector de pantalla, los valores siguen en el texto y en la tabla accesible. |

### Improvements v2 sin hacer (2026-12-12)

Página [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2), capturas en [`wireframes/v3/`](wireframes/v3/README.md), decisiones en [`DECISIONS.md`](DECISIONS.md) («Improvements v2»). Orden de trabajo acordado: 07 → 04/05 → 06 → 03 → 01.

| | Bloque | Falta |
| --- | --- | --- |
| ⚪ | 02 | Fondo gris y contenedores sin borde: **no se hace** (decisión del usuario: fondo blanco, tarjetas con borde). Comentar con Elena. |
| 🟡 | 07 | Hecho (S1), salvo lo que el DTO no trae: estado, fecha y duración en la etiqueta de cada evidencia (`Done Nov 28`, `6 min · Nov 14`); el tipo `Jira comment` y su icono (un comentario llega como `Jira work item`). `Loom video` se reconoce solo por el dominio del enlace pegado. Si el backend rechaza el guardado, se muestra su motivo en lugar de `Check your connection…`. Los logos de tipo van en `xxsmall` (el plan pedía `xsmall`). |
| 🟡 | 04 | Hecho: wizard (S2) y Rovo en `Modal` grande que descarta al cerrar (S3). Falta aprobar el texto del error de Rovo dentro del modal (`…edit the questions below yourself`). |
| ✅ | 06 | Tooltip de compañeros: no es un defecto de lectura; faltaban datos en el periodo (ver §5, «Comprobado: tooltip de compañeros»). |
| ✅ | 03 | Lista de reviews (S6): orden por cabecera, filtros y empty state sin resultados. El orden por `Status` es `Draft` → `Open` → `Closed`; se recuerda el orden, no los filtros (al volver de una review salen vacíos). |
| 🟡 | 01 | Hecho (S8): empty states con los textos de la tabla de v2 §01, en `AppEmptyState`. Faltan las ilustraciones (las hace Elena): todas usan `fairview-empty-review.svg`. Sin reviews, `New performance review` sale solo en el empty state; `View performance reviews` solo lo ve HR admin. Las vistas sin datos se comprobaron forzando la condición en local, no con una base vacía. |
| ✅ | P-1 | Temas y resúmenes de Rovo en Insights con el estilo de IA de ADS (S7): bloque en discovery y una tarjeta en surface por tema o sección. |
| 🟡 | Migas | La regla de v2 es «solo la página padre». Falta decidir dos pantallas: respuestas de una persona (`Performance reviews` o `Insights` > review > `Answers`, con D-19) y review de mi equipo vista por el manager (`Insights` > review, texto aprobado en D-04). |
| 🟡 | 01 y 04 | De la revisión de cierre: `Trends need more than one review` sale también cuando el filtro deja menos de 2 reviews cerradas; el aviso `N questions added` del wizard no se actualiza si después se añaden o borran preguntas. |

**Cierre (S9, 2026-12-14):** flujo recorrido en `david-dev` con la review `S9 closing check` (tres equipos `Fairview Demo Team`, 7 personas): crear, lanzar, responder (una autoevaluación y una de compañero), cerrar, Insights, `View answers` y `My results`. Con 1 de 3 respuestas de compañeros, las medias quedan ocultas. `Save review` tardó 21,9 s con el tunnel (límite 25 s). La review queda en `david-dev` hasta la reinstalación.

Borrador de comentario para Elena sobre v2 §02 (**sin publicar**):

> Elena, en §02 hemos mantenido el fondo blanco de Jira en lugar de `elevation.surface.sunken`, y los contenedores conservan el borde para que se distingan sobre blanco. El resto de v2 se aplica sobre esa base. ¿Te parece bien así?

### Aparcado: evidencias desde todo el Teamwork Graph (2026-12-12)

El usuario lo deja para más adelante. Objetivo: evidencias relacionadas con cada pregunta, buscadas por el grafo con todas sus relaciones. Es lo que diferencia a la app.

- **Hecho:** probadas las consultas en david-dev (§5); scopes de Loom y reuniones en el manifest, desplegados e instalados en Jira y Confluence de `one-atlas-aklz` (versión 13). Aún no hay ninguna consulta de Loom en el código.
- **Antes de seguir, datos en `one-atlas-aklz`** de alguien que esté en una review, dentro de su periodo: un vídeo de Loom (y una reunión grabada), un goal, una incidencia resuelta con fecha prevista y comentario, una página de Confluence y, si hay Bitbucket, un PR.
- **Después:** repetir la prueba del grafo (Loom, reuniones, goals, PRs, relaciones, `resolvedAt`, `dueAt`, descripción) y traer el diseño antes de tocar código: recogida única por evaluador, persona y periodo; elección por pregunta con Rovo, que pueda decir que nada encaja; relaciones solo de los candidatos.
- **Decidir entonces:** dónde guardar la recogida, tipo de evidencia para Loom, textos nuevos y `Review rules` (D-11).

## 5. Defectos

### Corregidos en esta revisión ✅

| Defecto | Corrección |
| --- | --- |
| La acción Rovo `suggest-evidence` tomaba el usuario del contexto sin cruzarlo con la identidad real, a diferencia de las otras dos acciones. | `resolveActionActor` en `resolveActionViewer.ts`, compartido por las tres acciones. Tests nuevos: usuario del contexto distinto del real e identidad ilegible devuelven `FORBIDDEN`. |
| `console.info` en cada resolución de identidad (`getCurrentUser.ts`, `jiraIdentityProvider.ts`). | Quitados. |
| Error crudo en los logs (`getCurrentUser.ts`, `migration.ts`, `health.ts`). | `logError`, que solo registra nombre y código. |
| `throw` en dominio (`aggregateReview.ts`, «Missing participant name or key»). | `aggregateReview` devuelve `Result`; `getInsights` propaga el error. |
| El aviso de evidencia (`EvidenceStatus.tsx`) se montaba con su `role="status"`, así que no se anunciaba. | Región siempre montada; el espacio solo se añade cuando hay mensaje. |
| El error de `+ Add evidence by link` no estaba asociado al campo. | `isInvalid` y `aria-describedby` en `LabeledField`. |
| El error al guardar del wizard no se anunciaba. | Región `alert` siempre montada. |
| El error al guardar del wizard salía arriba, fuera de la vista de quien pulsa `Save review` al final de Questions. | Al aparecer el error, la página sube hasta la cabecera. Comprobado en `david-dev`. |
| Con el nombre vacío y sin equipos, `Save review` decía `Selected teams have no members`: `saveReviewWithPeople.ts` leía los equipos y sus miembros antes de validar el formulario. | Valida primero con `validateReviewInput`. Test nuevo. Comprobado en `david-dev`: sin nombre sale `Review name is required` y, con nombre y sin equipos, `Select at least one team`. |

Comprobado con Playwright en `david-dev` 12.39.0 (2026-12-08), como HR admin y a 1440 px:

- **Formulario peer de `Test 2`:**
  - Sin nota, la zona del aviso ya está montada y no deja hueco.
  - Con 5 y sin evidencias, el aviso sale dentro de esa zona y `Next question` queda bloqueado.
  - `javascript:alert(1)` en `+ Add evidence by link` marca el campo como inválido, con `aria-describedby` apuntando al error.
- **Wizard:**
  - La zona `alert` vacía no deja hueco.
  - El error de guardado sale dentro de ella, con su espacio.
- **Datos tocados:** queda guardada la nota 5 de la primera pregunta en esa evaluación de `Test 2`, que es de prueba. No se creó ninguna review.
- **Rovo `suggest-evidence`** (agente `Fairview` abierto desde `Ask Rovo` en Jira; desde la página de la app el buscador de agentes no lo encuentra): sin datos de entrada devuelve las tareas pendientes para elegir; con review, persona y pregunta devuelve cinco incidencias de Jira como evidencia. Sin `FORBIDDEN` y sin identificadores de cuenta en la respuesta.

### Comprobado: tooltip de compañeros (2026-12-13)

Duda de Improvements v2 §06: ¿el tooltip sale sin datos porque no hay trabajo compartido o porque no se leen las señales? **Las señales se leen; sin cambios de código.** Comprobado en `david-dev` con el tunnel:

- La Draft `Review 2026` cubre del 1 de enero al 31 de marzo de 2027, un periodo futuro: no puede haber trabajo en él y los 18 tooltips dicen `Same team` (regla 5 de la asignación).
- Una Draft temporal con periodo del 1 de octubre al 13 de diciembre de 2026 y los tres equipos `Fairview Demo Team` mostró recuentos reales (por ejemplo, `7 shared work items · 5 comments` o `3 co-edited pages`). La Draft se borró después.

### Abiertos

| | Defecto | Propuesta |
| --- | --- | --- |
| 🟠 | **La demo no puede usar el periodo por defecto en `one-atlas-aklz`:** el wizard propone el último trimestre completo (hoy, julio–septiembre de 2026) y en esos meses no se creó ninguna incidencia asignada, así que saldría `Same team`. | En el vídeo, poner a mano del 1 de octubre al 31 de diciembre de 2026 ([DEMO.md](DEMO.md)). Desde el 1 de enero de 2027 ese es el periodo por defecto. |
| 🟠 | **`Save review` tarda cerca del límite del resolver:** unos 20 s con 3 equipos (7 personas) y periodo pasado, con el tunnel (2026-12-13; una medida). El límite es 25 s. | Medir desplegado y con un equipo de 10 o más antes del vídeo. |
| 🟡 | **`personKey` calculable desde fuera:** `sha256(reviewId:accountId)`, sin secreto. | Propuesto como riesgo aceptado, pendiente de confirmar (ver [DECISIONS.md](DECISIONS.md), «personKey sin secreto»). Siempre viaja junto al nombre de la persona evaluada, nunca junto a una respuesta de compañero, así que invertirlo no revela nada que la pantalla no muestre. Un HMAC obligaría a cambiar el puerto `PersonKeyProvider` a asíncrono en siete sitios y a guardar un secreto. |
| 🟡 | **`Next` y `Submit` deshabilitados** en el formulario (`FormActions.tsx`) no reciben foco ni dicen por qué. | Se mantiene `isDisabled`, porque la Definición pide «se bloquea Next» y debe verse bloqueado. Con el aviso de evidencia ya anunciado, quien usa un lector de pantalla oye el motivo al elegir la nota. Pendiente de confirmar (ver [DECISIONS.md](DECISIONS.md)). |
| 🟡 | **El wizard deja avanzar con el nombre vacío.** `Next` pasa de Details a People sin aviso; el error solo llega al pulsar `Save review`. | Validar cada paso al pulsar `Next`, con el error junto al campo. La Definición se cumple en backend; esto es UX. Los errores del wizard tampoco se asocian a su campo: el backend no dice qué campo falla. |
| 🟡 | **Calibración ausente sin explicación:** con equipos de menos de 3 evaluadores se suprime entera y HR no distingue «no hay» de «está oculto». | Mostrar el bloque con el texto de datos ocultos. Necesita un texto nuevo aprobado. |
| 🟡 | **`setManager` sin validar tipo ni estado de cuenta, ni longitud.** | Mismo filtro que `jiraUserSearch.ts`. |
| 🟡 | **Sugerencias de preguntas descartadas enteras** (`no usable suggestions`): visto 1 vez en unas 33 llamadas (2026-12-12), con la respuesta completa. No se reprodujo en 18 más; causa sin saber. | Registrar en el backend cuántas descarta cada regla del filtro (solo recuentos, sin texto) y, si vuelve, ajustar la regla. |
| 🔴 | **Evidencias: Teamwork Graph corta por límite de peticiones** (`RATE_LIMIT_EXCEEDED`, visto en Jira y Bitbucket, 2026-12-12). Cada pregunta repite la búsqueda de las cuatro fuentes, aunque solo depende de la persona y el periodo. Si fallan todas sale `Suggestions couldn't be loaded.`; si fallan algunas, salen menos evidencias o `No suggestions found.` sin avisar. Visto en 3 de 13 cargas seguidas, con un ritmo de prueba (una cada pocos segundos). | Buscar una vez por evaluador, persona y periodo y reutilizarlo en todas las preguntas. La clave incluye al evaluador porque se busca con sus permisos. Pendiente de decidir dónde guardarlo. |
| 🟡 | **Evidencias: se usa poco del Teamwork Graph** (decisión del usuario, 2026-12-12: buscar en todo lo que ofrezca, con sus relaciones, y relacionarlo con cada pregunta). Probado en david-dev con un usuario: estado, tipo y fechas de creación llegan y coinciden con Jira en 3 incidencias; `resolvedAt`, `dueAt` y descripción vinieron vacíos (sin confirmar si es que no hay dato). `atlassianUserWorkItems` (actualizado) y `atlassianUserContent` (páginas directas) funcionan. PRs, goals, Loom y relaciones salieron vacíos; Loom necesita scopes que la app no tiene y sin scope no hay error. | Diseñar la recogida única y la elección por pregunta. Sembrar datos (goal, Loom, PR, comentarios, fechas previstas) para poder comprobar el resto. |
| ⚪ | **Tope de tokens en las evidencias (600):** medido, sobra. Entre 164 y 290 tokens y 1,5–2,2 s (timeout 10 s). | Nada. |
| 🟡 | **Tope de tokens en los resúmenes (800):** sin medir, hace falta cerrar una review. | Medir al cerrar la próxima review de prueba. |
| 🟡 | **Spinner largo en Insights de una review** (más de 6 s en el site). | Medir; pintar KPIs y tabla primero o mostrar un skeleton. |

## 6. Verificaciones en el site sin hacer

- **Cierre automático en `windowCloses`** (FV-5): es el único criterio del slice sin marcar.
- **Resumen con el LLM real** en una review cerrada con 3 de 3 respuestas de compañeros.
- **Manager y participante sin rol HR:**
  - Menú.
  - `Reviews with your team`.
  - `/insights/reviews/<id>`.
  - `My results`.
  - Agente Rovo.

  Necesitan una segunda cuenta y una review lanzada con manager.
- **Settings con un usuario que no es administrador de Jira:** que no aparezca y que el resolver devuelva `FORBIDDEN`.
- **Fuentes de evidencia Bitbucket y Goals** (D-08) y **fecha de resolución de Jira** dentro del periodo.
- **Restricciones de página de Confluence** en Teamwork Graph y site sin instalación en Confluence (D-10).
- **`Try again`** de la carga de equipos y la causa de `TWG_NOT_PERMITTED`.
- **Accesibilidad:** los cambios de esta revisión, con un lector de pantalla.

## 7. Decisiones abiertas que afectan a lo anterior

- **Anonimato de los peers asignados:** ver §2.
- **D-07, datos semilla:** opción B elegida y preguntas respondidas (2026-12-08); ver DECISIONS.md.
- **D-08:** Bitbucket y Goals sin comprobar en el site.
- **D-10:**
  - Objetivos sin filtro de periodo.
  - Límite de 30 personas en las señales, con un corte por `accountId` sin aviso.
- **Riesgos aceptados a revisar:** media de referencia en heatmaps (2026-12-04) y los nuevos `history` / `selfValues` de Insights generales (pendiente de confirmar).
