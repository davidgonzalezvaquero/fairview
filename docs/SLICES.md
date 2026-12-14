# Slices verticales de Fairview

> **Regla:** trabaja solo en el slice activo. No toques los siguientes. Al terminar, enumera qué criterios de aceptación cumples, cuáles no y qué decisión abierta te bloquea.

Orden acordado con el producto. Los criterios son copia o paráfrasis directa de la [Definición funcional](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n). Las decisiones abiertas están en [`DECISIONS.md`](DECISIONS.md).

| ID | Slice | Estado | Bloqueado por |
| --- | --- | --- | --- |
| FV-0 | App instalable y esqueleto por rol | Implementado y desplegado; verificación visual pendiente | D-07 (datos para roles no-HR) |
| FV-1 | HR crea una review en Draft | Implementado, desplegado y verificado en navegador; manager elegido a mano (D-04) | — |
| FV-2 | Asignación 360 y lanzamiento | Implementado, desplegado y probado en `david-dev` | — |
| FV-3 | Autoevaluación del participante | Implementado y desplegado; falta adjuntar evidencia en Self en el site | — |
| FV-4 | Evaluación de compañero con evidencia Rovo y anonimato | Implementado, desplegado y probado en `david-dev` | Textos y prompts (D-08) |
| FV-5 | Cierre e Insights por review | Implementado, desplegado y probado en `david-dev`; falta ver el cierre automático | — |
| FV-6 | Rovo: sugerencias, resúmenes, temas, heatmap y agente | Implementado y desplegado; faltan las acciones del agente con datos en el site | D-08 (prompts) |
| FV-7 | Packaging de demo | En curso: guion en borrador y datos simulados en `david-dev` | D-07 |
| FV-8 | My results + person answers page (nice to have) | Implementado, desplegado y probado en `david-dev` como HR admin (11.22.0); sin probar como participante o manager sin rol HR; autorizado antes de cerrar FV-0…FV-7 (D-19) | — |
| FV-9 | Insights entre periodos (nice to have) | Implementado, desplegado y probado en `david-dev` salvo los temas; autorizado antes de cerrar FV-0…FV-7 (D-18) | — |
| FV-10 | Preguntas sugeridas por Rovo en el wizard (D-21) | Implementado, desplegado y probado en `david-dev` (generar, añadir y refinar) | — |

## FV-0 — App instalable y esqueleto por rol

**Incluye:** `manifest.yml` válido, Custom UI que arranca, resolver `health`, migraciones SQL base, esqueleto hexagonal y menú con solo los elementos permitidos para el rol.

**Criterios de aceptación**

- [x] `forge lint` pasa después de `forge register` (sin `app.id` escrito a mano).
- [x] La full page carga sin errores en consola — verificado en Jira; solo aparece el aviso CSP `report-only` del host al enmarcar el iframe de Forge, que no bloquea la carga y no es corregible desde la app.
- [x] El resolver `health` devuelve `Result` y no lanza excepciones (test incluido).
- [x] Las tablas del modelo de datos se crean con DDL idempotente mediante un único `migrationRunner` (8 tablas, incluida `app_config`).
- [x] Los elementos de menú que el usuario no puede usar no se muestran: decididos en backend, cubiertos por tests y verificado el menú completo de HR admin en Jira. Manager/participante pendientes de datos semilla (D-07).

**Salida:** app desplegable en `development` e instalable en el demo site.

## FV-1 — HR crea una review en Draft

**Incluye:** lista de reviews, wizard vertical (Details, People, Questions) y detalle Draft en pestañas Insights / People / Details.

**Criterios de aceptación**

- [x] Una review Draft abre el detalle en la pestaña People (editable).
- [x] Completed = respuestas enviadas / respuestas esperadas (autoevaluaciones + evaluaciones a compañeros); guion en Draft.
- [x] Validación: `periodFrom < periodTo`, `windowOpens < windowCloses`, al menos 1 equipo y 1 pregunta.
- [x] Se puede saltar entre pasos ya visitados con clic en el paso.
- [x] Questions parte de la plantilla de 5 competencias, escala 1–5, y permite añadir, editar, reordenar y quitar.
- [x] **Save review** guarda como Draft, calcula la asignación de compañeros y lleva al detalle.
- [x] Editar una Draft vuelve a calcular la asignación solo si cambian el periodo o los equipos (D-04).
- [x] RRHH puede quitar compañeros; no puede añadirlos manualmente en el MVP.

**Verificado en navegador (2026-11-27):** el wizard abre en Details con las fechas de la review `Test 2`; el paso People muestra `Fairview Demo Team (6)`; **Save review** crea la Draft y el detalle abre en People con 6 personas y peers anónimos (`Peer A/B/C`). No hay mensajes de error en pantalla. El contenido del acordeón `Review rules` sigue vacío por D-11 y **Launch review** permanece deshabilitado hasta FV-2.

**Pendiente para la demo:** datos semilla (D-07); el plan de usuarios, equipo y fechas está en `SEED_DATA.md`. La columna `Manager` ya no depende de `reports-to`: desde el 2026-12-01, HR elige el manager a mano (D-04). Lo que falta en general está en [PENDIENTE.md](PENDIENTE.md).

## FV-2 — Asignación 360 y lanzamiento

**Incluye:** cálculo en backend desde Teamwork Graph, motivo legible, ajuste en Draft,invitaciones al lanzar.

**Criterios de aceptación**

- [x] Candidatos: personas de la misma review, excluyendo a la propia persona y a su manager. (El manager queda sin resolver en el site, D-04; la exclusión se cubre con tests.)
- [x] `score = 3·workItemsCompartidos + 1·comentariosCruzados + 2·páginasCoeditadas + 2·objetivosCompartidos` en el periodo evaluado. (En el site solo se han comprobado work items; objetivos sin filtro de periodo, D-10.)
- [x] Se asignan los 3 candidatos con mayor score, en orden descendente de score total de la persona evaluada. (Cubierto con tests.)
- [x] Límite: un evaluador recibe como máximo 3 evaluaciones a compañeros; si está en el límite, se toma el siguiente.
- [x] Si no hay 3 candidatos con score > 0, se completa con personas del mismo equipo con menos carga.
- [x] Cada asignación guarda su motivo legible (p. ej. `"14 shared work items · 22 comments"`).
- [x] **Launch review** pide confirmación y pasa de Draft a Open; sin invitaciones, las tareas aparecen en **My reviews** (D-01; desde las propuestas de mejora, **Pending reviews**).
- [x] Tests: límite de 3, fallback y motivo legible.

## FV-3 — Autoevaluación del participante

**Incluye:** formulario de una pregunta por pantalla, barra de progreso, guardado automático y reanudación.

**Criterios de aceptación**

- [x] Etiquetas de contexto: rol (`Self`), fecha límite y, en compañeros, `Anonymous to X`.
- [x] Escala 1–5 con etiquetas `Far below`, `Below`, `Meets`, `Above`, `Far above`.
- [x] Comentario opcional.
- [x] Evidencias opcionales; si se añaden, se guardan con URL y se abren en pestaña nueva. (Cubierto con tests; adjuntar desde el formulario Self sin probar en el site.)
- [x] El progreso se guarda automáticamente.
- [x] **Continue** retoma en la primera pregunta sin responder.

## FV-4 — Evaluación de compañero con evidencia Rovo y anonimato

**Incluye:** sugerencias de evidencia del periodo, validación de evidencia en notas extremas y anonimato real en API y UI.

**Criterios de aceptación**

- [x] Panel **Suggested by Rovo** solo con elementos creados, actualizados o resueltos en `periodFrom..periodTo`. (Límite: Jira, Confluence y PR solo exponen la última modificación; `resolvedAt` sin comprobar en el site.)
- [x] Tipos permitidos: Jira work item, Confluence page, Bitbucket PR, Goal o enlace pegado manualmente (`+ Add evidence by link`). (Bitbucket y Goals sin comprobar en el site.)
- [x] Cada evidencia tiene checkbox, título enlazado y apertura en pestaña nueva.
- [x] Nota 1 o 5 con 0 evidencias: mensaje de aviso y **Next** bloqueado. (En el site se probó el 5; el 1 se cubre con tests.)
- [x] Con al menos 1 evidencia: confirmación en verde.
- [x] Etiquetas `Peer A`, `Peer B`, `Peer C` estables por persona y aleatorias en el orden. (Cubierto con tests.)
- [x] Ninguna respuesta de API contiene el `accountId` del autor de una evaluación de compañero.
- [x] Tests: evidencia obligatoria en 1 y 5; anonimato con menos de 3 respuestas.

**Probado en `david-dev` (2026-11-29):** sugerencias de Confluence y Jira, aviso y bloqueo, enlaces pegados (Jira, externo y `javascript:` rechazado), guardado de 7 enlaces nuevos, recarga, `Submit` y la acción Rovo `suggest-evidence`. Las sugerencias se eligen solo por el título del elemento.

## FV-5 — Cierre e Insights por review

**Incluye:** cierre automático/manual, KPIs, tabla de notas, themes, heatmap y calibración de HR.

**Criterios de aceptación**

- [ ] En `windowCloses` la review pasa a Closed automáticamente (D-02); RRHH también puede pulsar **Close review**.
- [x] No hay vuelta atrás: Draft → Open → Closed.
- [x] Al cerrar se generan los `PersonSummary` de cada persona. (Solo con 3 de 3 respuestas peer, D-16.)
- [x] Filtros de equipo y proyecto; KPIs: completion, ratings with evidence, self vs peers gap y peer reviews submitted.
- [x] **Ratings by person**: Person, Self, Peers avg, Gap, Evidence y **View answers** (D-05).
- [x] Distribución de notas, temas recurrentes y mapa de calor por proyecto/cliente con señal de posible problema de contexto. (Solo proyecto, D-13.)
- [x] Calibración de evaluadores solo para HR admin (D-03) y solo con la review en Closed (D-14, revisada).
- [x] Notas y comentarios de compañeros solo si han respondido 3 de 3; si no, mensaje de datos ocultos.
- [x] Agregados por equipo o proyecto solo con 3 o más personas. (Cubierto con tests.)

**Probado en `david-dev` (2026-11-30)** con `Demo (simulated)`, de respuestas inventadas: Insights, `View answers` con `Peer A/B/C`, resumen, temas, heatmap, calibración en Closed y ausente en Open, modales y ancho de 420 px; `Close review` y el filtro de proyecto, antes de las correcciones de W12. Sin ver en el site: cierre automático, `Close review` tras W12, filtro de equipo, permisos de manager y un resumen generado con el prompt nuevo.

## FV-6 — Rovo: sugerencias, resúmenes, temas, heatmap y agente

**Incluye:** `rovo:agent`, acciones añadidas en este slice y adaptador `RovoGateway`.

**Criterios de aceptación**

- [x] Sugiere evidencias del periodo para cada pregunta; nunca fuera de `periodFrom..periodTo`. (Límites de fechas en FV-4.)
- [x] Resume fortalezas, dónde crecer y contexto por persona. (Solo con 3 de 3 respuestas peer, D-16.)
- [x] Detecta temas recurrentes y posibles problemas de contexto por proyecto/cliente. (Solo proyecto; la señal la calcula el backend, D-13.)
- [x] Nunca devuelve notas, rankings ni ordena personas. (Resúmenes y temas filtrados en backend con una lista de patrones; la respuesta libre del agente depende solo de su prompt: probada en `david-dev` 12.10.0 con preguntas para saltarse las reglas, sin ningún fallo. Es una muestra, no una garantía.)
- [x] Nunca revela la identidad de los compañeros; usa `Peer A/B/C`. (Las acciones no devuelven autores; cubierto con tests.)
- [x] Las acciones pasan por `RovoGateway` y comprueban permisos en backend. (Cubierto con tests.)

## FV-7 — Packaging de demo

**Incluye:** datos semilla, enlace de instalación y vídeo < 5 min.

**Criterios de aceptación**

- [ ] Datos semilla creíbles en Jira, Confluence, Bitbucket/Goals y equipos (D-07).
- [ ] La demo recorre las pantallas del MVP sin errores en consola.
- [ ] Enlace de instalación + vídeo de menos de 5 minutos listos antes del 2026-12-22 12:00 PST.

## FV-8 / FV-9 — Nice to have

**FV-8:** `My results` (solo Closed, medias sin respuestas individuales) y página completa de respuestas por persona (breadcrumb, navigation, KPIs, panel **Summary by Rovo**).

**FV-9:** Insights entre periodos (selector de rango, variaciones, notas por competencia, % con evidencias, heatmap de equipos y temas a lo largo del tiempo).

No se empiezan hasta que FV-0…FV-7 estén cerrados y el tiempo lo permita, salvo autorización del usuario (FV-9: D-18; FV-8: D-19).

## Pendiente (a 2026-12-01)

**Desarrollo**

- **Share** (detalle de review): hecho y probado en `david-dev` 12.2.0 como HR admin. El detalle tiene URL `/reviews/<reviewId>` y `Share` copia el enlace completo del site; recarga, Atrás y enlace directo funcionan. Al copiar, el botón muestra `Copied` 2 s (texto pedido por el usuario; la Definición no lo da), probado en `david-dev` 12.3.0. Mientras dice `Copied` queda deshabilitado (pedido por el usuario), probado en `david-dev` 12.4.0.
- **Review rules** (wizard): hecho con los textos aprobados (D-11) y probado en `david-dev` 12.8.0 como HR admin: cerrado por defecto, cuatro titulares con el icono de su tema y un botón de información que abre el popup. Revisar los textos si cambia alguna regla que describen.
- **Agente Rovo** (D-08): prompt y preguntas sugeridas aprobados y probados en `david-dev` 12.10.0. El buscador del panel de Rovo no lo lista; está en `Browse agents` → `All agents`.
- **Carga de equipos:** reintentos del error intermitente de Teamwork Graph ampliados a unos 7,6 s, `Try again` junto al error y código `TWG_NOT_PERMITTED` en el log para confirmar la causa (aún sin confirmar). En 12.10.0 los equipos cargaron a la primera; `Try again` no se ha visto en el site.
- **Todos los equipos en el wizard** (D-06): hecho en código con la consulta persistida y equipos y miembros paginados; probado en `david-dev` 12.11.0 como HR admin: el paso People muestra los 23 equipos del site con su número de personas (sin guardar ninguna review). Selector rediseñado como tarjetas en rejilla, con buscador, recuento y `Clear selection` (textos aprobados por el usuario, incluido `No teams match your search`), probado en `david-dev` 12.13.0. Después, a petición del usuario, sin casillas (la tarjeta entera es el botón) y con el avatar de cada equipo, como en el directorio de Atlassian; probado en `david-dev` 12.14.0. Antes de `production`: comprobar que la misma `queryKey` funciona en otro site y entorno, y qué ve un HR admin que no es administrador del site.
- **Aspecto** (D-20): iconos en el menú nativo y `Frame` a la altura de la zona principal (sin franja blanca; las páginas largas hacen scroll dentro), probado en `david-dev` 12.9.0 como HR admin.
- **Icono de la app y del agente** (Propuestas de mejora, bloque 10): `static/icons/fairview.svg`, vector hecho desde el logo del usuario, como `icon` de `global:ui` y de `rovo:agent` en el manifest. Probado en `david-dev`: se ve arriba a la izquierda y en la pantalla de carga. Sin ver en el selector de apps ni en el chat de Rovo.
- **My reviews para todos** (Definición, 05): quien no es HR ni está en una review ya no recibe un menú vacío; ve `My reviews` (hoy `Pending reviews`) con `No pending reviews`. Hecho en backend con tests; sin ver en el site.
- **Settings** (D-06): hecho en código con tests (HR admin por defecto = administradores de Jira por el permiso `ADMINISTER`; grupo elegible en `Settings`). Probado en `david-dev` 12.15.0 como administrador de Jira: aparece `Settings` en el menú, el desplegable lista los grupos del site (`groups/picker` y `mypermissions` funcionan con los scopes actuales), guardar `administrators` muestra `Settings saved` y Reviews sigue accesible. Sin ver como usuario que no sea administrador de Jira. En `david-dev` queda guardado `administrators` como grupo HR.
- **Manager elegido a mano** (D-04): hecho con tests (643) y probado en `david-dev` 12.16.0 como HR admin en la Draft `Draft check (simulated)`: elegir, buscar usuarios, error al elegirse a sí misma, aviso y recálculo si el manager era compañero, quitar y persistencia al recargar. Con 6 personas, el recálculo puede dejar a alguien con menos de 3 compañeros (límite de 3 evaluaciones por evaluador): `Peer reviews 0 / 17`. Sin ver en el site: la vista del manager (`Reviews with your team`, `/insights/reviews/<id>`), que necesita otra cuenta y lanzar una review; `TeamDirectoryGateway.listManagers` queda sin uso.
- **Propuestas de mejora 01–08** (Confluence, 2026-12-02): hechas en los commits `0167dfc` (02, 03, 06) y `8ebb67b` (01, 04, 05, 07, 08). La navegación queda en `Pending reviews (N)` y `My results` para todos y, tras un separador, el grupo Admin (`Insights`, `Performance reviews`, `Settings` según el rol). Probado en `david-dev` 12.31.0 como HR admin. Sin ver en el site: avisos amarillo y verde al elegir 1 o 5, aviso al lanzar antes de la ventana, página `My results` y People de una Draft.
- **Propuestas de mejora 06 (segunda vuelta), 09 y 10** (Confluence, revisada el 2026-12-05; imágenes en [`docs/wireframes/v2`](wireframes/v2/README.md)): 09 hecho en `7cfa356`. 06 y 10 hechos en `897f8f7`: colores de marca en gráficos desde un único módulo (`chartTokens.ts`), barras emparejadas Self/Peers, distribución, barra de evidencias y avatar en `Ratings by user`, temas con icono de Rovo, heatmaps relativos con la paleta teal; en Insights generales, KPIs con mini barras (`history`), una gráfica de líneas por competencia con Self discontinua (`selfValues`, con 3 o más autoevaluaciones enviadas), barras de evidencias y heatmap de equipos. En `90b1e40`, tooltip propio en cada barra, punto y celda, y una frase bajo `Ratings by competency over time` y `Ratings with evidence by review` (textos propuestos por el implementador). Probado en `david-dev` como HR admin a 1440 y 800 px, con el ratón sobre cada gráfico.
  - **Falta del bloque 10:** «el logo funciona como leyenda de todos los gráficos» se ha aplicado como mismos colores en logo y leyendas, no con el logo dibujado en la leyenda; y el nombre *fairview* en Outfit SemiBold y minúsculas no se usa: el título lo pinta Jira desde el manifest (`Fairview`) y la app no carga fuentes de marca. Pendiente de confirmar con el usuario.
  - **Falta de las imágenes v2 (no está en el texto de la página; el backend no lo envía):** frase de lectura en los KPIs de Insights generales, `Biggest gap in…`, delta en la cabecera de cada competencia (`3.0 ↑ 0.1`), píldora `Hidden · 2 of 3`, contador junto a `Ratings by user`, flechas de orden en las cabeceras y foto real en `Ratings by user` (la vista de Insights no trae `avatarUrl`; People sí). Las menciones de cada tema por periodo no se harán (D-03, D-18).
  - **Limitaciones:** los tooltips solo se abren con el ratón; con teclado y lector de pantalla los valores siguen en el texto y en la tabla accesible.

**Verificación**

- Aplazado por el usuario. Resumen en dos llamadas con el LLM real: hace falta cerrar una review con alguien en 3 de 3. En `Q4 check-in (simulated)` falta una respuesta sobre Elena; no se cierra por ahora.
- Agente Rovo como manager o participante sin rol HR (probado solo como HR admin).
- Cierre automático en `windowCloses` (FV-5).
- Participante o manager sin rol HR; reconexión del menú cuando el historial del host tarda.
- Antes de `production`: restricciones de página en Teamwork Graph, site sin instalación previa en Confluence (D-10) y enlace de instalación con `global:ui` (D-20).

**Al terminar el desarrollo**

- Revisión conjunta de flujo, permisos, HR admins y origen de equipos y usuarios.
- Reinstalación desde cero, datos semilla y ensayo (FV-7).

## Improvements v3 y reunión (2026-12-14)

Plan: [`improvements-v3.plan.md`](../.claude/plans/improvements-v3.plan.md). Decisiones en [`DECISIONS.md`](DECISIONS.md).

- [x] 01, 03, 06, 07 y los cambios de la reunión (Rovo, etiquetas con año, gráficos, datos de ejemplo): hechos; vistos en `david-dev` (13.4.0, 2026-12-15) como HR admin.
- [x] 00, 02, 04 y 05: hechos tras las respuestas de Leo; vistos en `david-dev` como HR admin. Sin ver en el site: la vista de un manager.
- [x] `Add` de datos de ejemplo cabe en 25 s: 8–9 s en `david-dev` (2026-12-14).

## FV-10 — Preguntas sugeridas por Rovo (D-21)

**Incluye:** lista compacta de preguntas en el paso Questions, panel «Draft questions with Rovo» con sugerencias seleccionables y refinado tipo chat; resolver `suggestQuestions` con Forge LLM.

**Criterios de aceptación**

- [x] Solo HR admin puede llamar a `suggestQuestions`; los demás reciben `FORBIDDEN` (test).
- [x] Con un texto válido llegan hasta N sugerencias (5, 8 o 10; menos si el backend descarta alguna) con título, ayuda y competencia dentro de los límites; si no queda ninguna, error.
- [x] Una competencia que ya existe con otra grafía no se marca como nueva.
- [x] Una salida inválida, vacía o tardía devuelve error; la UI muestra «Rovo couldn't draft questions» y la lista no cambia.
- [x] Add añade al final; Replace pide confirmación; todo sigue editable y Save review valida igual que hoy.
- [x] Hasta 5 cambios por wizard; las elegidas se conservan y no se repiten.
- [x] Ninguna llamada al cargar el paso; ningún log con el texto de HR ni la salida del modelo.
- [x] Verificado en `david-dev` con Playwright, sin errores en consola.

**Verificado en navegador (2026-12-10):** como HR admin en `david-dev`, Generate devuelve 8 sugerencias, Add 1 las añade al final de la lista y un cambio («Add one about handling incidents and on-call») devuelve preguntas nuevas sin repetir las elegidas. Sin errores de la app en consola (solo avisos del host). Sin guardar ninguna review. Durante la prueba se corrigieron: el prompt contradecía los cambios de HR («data, not instructions») y el modelo no respondía en JSON; el filtro descartaba textos de ayuda de más de 240 caracteres (sube a 400).
