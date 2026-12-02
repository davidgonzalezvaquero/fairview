# Qué falta por completar — revisión del 2026-12-02

Revisión de rama `feat/fairview-mvp` en `50833b9` (sin cambios locales), contrastada con:

- La [Definición](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) (live doc, versión del 2026-12-01) y [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26) (Idea, estado `Parking lot`).
- Los 7 wireframes de la Definición. Siguen en versión 1 y son idénticos a `docs/wireframes/`.
- `david-dev` (12.16.0) recorrido con Playwright como HR admin, a 1440 px y 420 px, sin guardar, lanzar ni cerrar nada. Solo se pulsó `Start` en una tarea peer para ver el formulario.
- Cuatro revisiones de solo lectura sobre el código: cobertura de la Definición (`reviewer`), seguridad y anonimato (`security`), accesibilidad y UX (`a11y-architect`) y preparación de entrega Forge (`forge-app-review` + coste).

Estado general: `npm run validate` y `forge lint` pasan. No hay hallazgos críticos ni altos de seguridad. Todas las pantallas de la Definición existen, incluidas las NICE TO HAVE. Lo que queda es sobre todo **verificar en el site**, **datos de demo**, **entrega** y un puñado de defectos.

Leyenda: 🔴 bloquea la entrega o la demo · 🟠 importante · 🟡 menor.

---

## 1. Entrega del concurso (22-dic, 12:00 PST)

| | Pendiente | Detalle |
| --- | --- | --- |
| 🔴 | **Consulta persistida de equipos en otro site** (D-06) | `teamworkGraphTeamDirectory.ts:14` fija una `queryKey` registrada para esta app en `one-atlas-aklz`. Se desconoce si sirve en `production` y en el site del jurado. `saveReviewWithPeople.ts:47` llama a `listTeams()` sin alternativa: si falla, no se puede guardar ninguna review y la demo entera cae. Hay que probarlo con una instalación de `production` en un site limpio. Si falla, decidir un fallback (equipos del usuario con consultas curadas) o, como mínimo, un error claro. |
| 🔴 | **HR admin en una instalación limpia** (D-06) | Sin grupo guardado, el HR admin es quien tiene `ADMINISTER`. Falta comprobar que `mypermissions` funciona con los scopes actuales en un site nuevo. Si falla, `readIsJiraAdmin` cierra el acceso y nadie es HR. |
| 🔴 | **Enlace de instalación** | `forge deploy -e production`, distribución en la consola y prueba del enlace en un site limpio, con aceptación de los scopes `read:graph:*` y `llm` (FV-7, tarea H). |
| 🔴 | **Datos semilla** (D-07) | Sin ellos la función estrella no luce. En el formulario peer de `Q4 2026 performance review`, el panel muestra `Recent activity` y `No suggestions found.`, sin ninguna evidencia sugerida. Además, `Draft check (simulated)` deja a una persona con solo 2 compañeros. Plan en `docs/SEED_DATA.md`: sin crear. |
| 🟠 | **Reinstalación desde cero y ensayo** | El site tiene 17 reviews de prueba con nombres repetidos (`Test 2` ×2, `Q4 2026 results (simulated)` ×2). Se verían en el vídeo. |
| ✅ | ~~**Timeouts**~~ | Hecho el 2026-12-03. Los resolvers tienen un límite fijo de 25 s que no se puede subir. `fairview-close-fn` pasa a `timeoutSeconds: 120`. La lista de equipos se guarda 5 min por site y usuario (`viewerTeamCache.ts`), y `listTeams`, el guardado y los nombres de equipo la comparten. En david-dev, guardar un Draft con recálculo tarda unos 5 s. |
| 🟡 | **Icono de app y agente** (tarea I) | Siguen siendo genéricos. Falta el SVG `fairview-app-icon`. |
| 🟡 | **Vídeo < 5 min** | Lo hace un compañero. `docs/DEMO.md:226-229` aún habla de «managers (D-04, sin resolver)»: hay que actualizarlo al manager elegido a mano. |

## 2. Verificaciones en el site sin hacer

Ya figuraban en `docs/SLICES.md` y `.claude/plans/next-tasks.md` (tarea G):

- **Cierre automático en `windowCloses`** (FV-5, único criterio sin marcar). `Q4 check-in (simulated)` aparece ya como **Closed** en la lista (29 %), aunque la nota dice que se quedaba abierta. Hay que confirmar si la cerró el trigger o una persona: si fue el trigger, el criterio queda demostrado.
- **Resumen con el LLM real** en una review cerrada con 3 de 3. En `Q4 2026 results (simulated)` hay resúmenes visibles (ver mejoras, sección 2.3).
- **Participante sin rol HR** y **manager** (necesitan una segunda cuenta y una review lanzada con manager asignado): menú, `Reviews with your team`, `/insights/reviews/<id>` y agente Rovo.
- **Settings como no administrador de Jira:** que no aparezca y que el resolver devuelva `FORBIDDEN`.
- **`Try again`** de la carga de equipos y la causa de `TWG_NOT_PERMITTED`.
- **Fuentes de evidencia Bitbucket y Goals** (D-08): solo comprobadas en documentación (`bitbucketEvidenceSource.ts:17`, `goalEvidenceSource.ts:25`).
- **Restricciones de página de Confluence** en Teamwork Graph y site sin instalación en Confluence (D-10).
- **Fecha de resolución** de Jira (`resolvedAt`) en el periodo.

## 3. Defectos encontrados en esta revisión

| | Defecto | Evidencia | Propuesta |
| --- | --- | --- | --- |
| ✅ | **Hecho el 2026-12-03.** Causa confirmada: la lectura de nombres de equipo fallaba a ratos y el orden cambiaba entre llamadas. Ahora se ordena solo por nombre de persona, y los nombres de equipo salen de la caché. Comprobado en david-dev: las flechas siguen la tabla (1–6). ~~**El paginador de la página de respuestas no sigue el orden de la tabla.** En `Q4 2026 results (simulated)`, la tabla `Ratings by person` muestra a Alana Grant primera, pero su página dice `4 of 6` y `›` recorre Alana → Cassi → Max. | Playwright. El backend ordena por equipo y luego por nombre (`aggregateReview.ts:134-139`), pero la tabla salió en orden alfabético puro. Causa probable, sin confirmar: el nombre de equipo no llega en una de las dos llamadas a `getInsights` (`teamworkGraphTeamNameReader`). | Reproducir y fijar un único orden. Mostrar el equipo bajo el nombre, como en el wireframe 04, dejaría el orden a la vista. |
| ✅ | ~~**Guardado concurrente de respuestas**~~ **Hecho el 2026-12-03:** índice único (migraciones v009–v011, que primero quitan los duplicados) y un upsert que solo escribe si la asignación no está enviada y la review está Open. Comprobado en david-dev. | `sqlAnswerRepository.ts:36-64`: hace SELECT y luego INSERT, sin índice único `(assignment_id, question_id)`. Dos autoguardados en paralelo crean dos filas y la nota cuenta doble en medias y heatmap. Un guardado en carrera con `Submit` puede modificar una respuesta ya enviada. | Índice único con upsert y `UPDATE … WHERE` asignación no `SUBMITTED` y review `OPEN`. |
| ✅ | ~~**Carrera Draft/Launch**~~ **Hecho el 2026-12-03:** cada escritura del Draft lleva la condición `status='DRAFT'` en SQL. El lanzamiento exige preguntas y una autoevaluación por participante, y quien guarda relee el estado al terminar. Comprobado en david-dev: se guarda con recálculo y `W4 signals` se lanza y queda Open. | `saveReviewWithPeople.ts:~109-135`, `setParticipantManager.ts` y `removePeer.ts` comprueban `DRAFT` en código y después borran o actualizan sin condición SQL. Un HR que lanza mientras otro guarda puede dejar una review Open sin asignaciones o cambiar el manager tras lanzar. | Añadir `AND status='DRAFT'` (subconsulta) a `DELETE`/`UPDATE`. |
| 🟡 | **El wizard deja avanzar con el nombre vacío.** `Next` pasa de Details a People sin avisar; el error `Review name is required` solo llega al pulsar `Save review`. | Playwright y `validateReviewInput.ts:17`. | Validar cada paso al pulsar `Next`, con el error junto al campo. El criterio de la Definición se cumple en backend; esto es UX. |
| 🟡 | **Calibración ausente sin explicación.** En la review Closed no aparece `Reviewer calibration` ni un mensaje: con equipos de menos de 3 evaluadores se suprime entero. HR no distingue «no hay» de «está oculto». | Playwright (`Q4 2026 results (simulated)`). | Mostrar el bloque con el texto de datos ocultos. Hace falta texto nuevo y aprobado. |
| 🟡 | **Spinner largo en Insights de una review.** Más de 6 s en `Q4 2026 results (simulated)`, con un spinner sin texto. | Playwright. | Medir. Pintar KPIs y tabla primero y temas después (ya van aparte), o un skeleton. |
| 🟡 | **`Reviews completed` muestra `—` en Draft.** La Definición pide «4 KPIs a cero». | `ReviewKpis.tsx:~48`, `reviewViewBuilder.ts:45`. | Mostrar `0%`, o aceptarlo y anotarlo. |
| 🟡 | **Acción Rovo `suggest-evidence` sin verificar la identidad.** Toma el actor de `context` sin cruzarlo con `asUser().getCurrentIdentity`, como sí hacen las otras dos acciones. | `suggestEvidenceAction.ts:44-49` frente a `resolveActionViewer.ts:28-33`. | Reutilizar `resolveActionViewer`. |
| 🟡 | **Logs con el error crudo**, contra la regla del proyecto. | `getCurrentUser.ts:24`, `migration.ts:55`, `health.ts:11` (usar `logError`). `console.info` en cada resolución de identidad (`getCurrentUser.ts:21`, `jiraIdentityProvider.ts:67`). | `logError` y quitar los `info`. |
| 🟡 | **`throw` en dominio** | `aggregateReview.ts:46` («Missing participant name or key»). | Comprobar que el resolver lo captura y devuelve `Result`. |
| 🟡 | **`suggestedByRovo` lo decide el cliente** | `resolveAnswerEvidence.ts`: un enlace propio se puede etiquetar como «Suggested by Rovo». | Aceptarlo solo si la URL estaba en las sugerencias del servidor. |
| 🟡 | **`personKey` predecible** | `sha256(reviewId:accountId)` sin secreto (`sha256PersonKeyProvider.ts:6`). Hoy no se explota, porque el alcance se filtra aparte. | HMAC con secreto por instalación. |
| 🟡 | **`setManager` sin validar tipo ni estado de cuenta, ni longitud** | `setParticipantManager.ts:~60-66`, `setManager.ts`. | Mismo filtro que `jiraUserSearch.ts`. |

## 4. Accesibilidad (WCAG 2.2 AA) con impacto alto

Hechos en código; sin probar con lector de pantalla.

1. `EvidenceStatus.tsx:24`: el aviso «A 5 needs evidence» y la confirmación verde se montan junto con su `role="status"`, así que no se anuncian. Dejar la región siempre montada, como ya hace `SuggestionsNotice.tsx:18`.
2. `FormActions.tsx:37-41`: `Next` y `Submit` deshabilitados no reciben foco y no dicen por qué. Usar `aria-disabled` con `aria-describedby` al aviso.
3. `ShareButton.tsx:21-29`: al copiar, el botón se deshabilita y el foco se pierde. Región `status` hermana y no deshabilitar.
4. `ReviewWizard.tsx:111` y `LabeledField.tsx:23-30`: los errores no se asocian al campo (`isInvalid`, `aria-describedby`).
5. `AddEvidenceLink.tsx:39-40`: el error del enlace no se asocia al input.

Medios y bajos: ver [MEJORAS.md](MEJORAS.md), sección 3.

## 5. Documentación desactualizada o contradictoria

| Documento | Qué está mal |
| --- | --- |
| `README.md:92-100` | Marca FV-1…FV-9 como «Pendiente». |
| `docs/SPECIFICATION.md:3, 31-32` | El estado es el de FV-0/FV-1 (v4.0.0). |
| `docs/SLICES.md:10-11, 51, 59` | FV-1 y FV-2 siguen «bloqueados por D-04» y hablan de la consulta `reports-to`, cuando D-04 ya es «manager a mano». |
| `docs/DECISIONS.md:10-11` | La tabla dice D-04 «En revisión» y D-05 «panel en Insights». Los cuerpos de D-04 (2026-12-01) y D-19 lo sustituyen. |
| `docs/DECISIONS.md:~177-188` | Dice «D-04: permisos de manager solo en backend, sin pantalla», «panel `View answers` sin breadcrumb ni flechas» y «manager sin resolver» en «Desviaciones conocidas». Todo superado. |
| `docs/DEMO.md:226-229` | Managers «sin resolver». |
| Definición (Confluence) | «Pendiente anotar las desviaciones en la Definición» (D-01, D-12, D-13, D-14, D-20, D-04 a mano, D-06 Settings) sigue sin hacerse. Hay 2 comentarios abiertos: el de alcance (Elena → Leo, «Reviso») y el de anonimato de peers en la imagen 03 (Elena, 2-dic: «Investigo y te digo»). |

## 6. Decisiones abiertas que afectan a lo anterior

- **D-10, límite de 30 personas en señales:** el corte es por `accountId`, no por relevancia, y no avisa. Si la persona evaluada queda fuera, recibe compañeros de relleno. Opciones pendientes: avisar, subir el límite o documentarlo.
- **D-07, datos semilla:** abierta.
- **D-08:** Bitbucket y Goals sin comprobar en el site; objetivos sin filtro de periodo (D-10, `goalSignals.ts:7`).
- **Comentario de anonimato en la imagen 03:** si producto decide que tampoco en Draft se ven nombres de peers, cambia D-12 y los textos de `Review rules` (D-11).

## 7. Lo que se ha comprobado y está bien (resumen)

- **Lista de Reviews:**
  - Orden Draft → Open → Closed.
  - Guion en Draft y barra con %.
  - `+ Create review`.
- **Wizard:**
  - Vertical, con `Review rules` cerrado y sus 4 temas.
  - Textos de los bloques de fechas.
- **Detalle Draft:**
  - `Share` y `Launch review`.
  - 4 KPIs.
  - Chips con ×.
  - `Select a manager`.
  - `No insights yet` con `Launch review`.
  - Details con `Edit details`.
- **Detalle Closed:**
  - Filtros de equipo y proyecto.
  - 4 KPIs.
  - `Ratings by person` con `View answers`.
  - Distribución, temas «by Rovo» y heatmap con señal.
  - People con `x of 3` y Details en solo lectura.
- **Respuestas de una persona:**
  - Breadcrumb, flechas, KPIs y chips `Self` / `Peer A/B/C`.
  - `Summary by Rovo` con Strengths, Where to grow y Context.
  - Muy fiel al wireframe 05.
- **My reviews:**
  - Cards por review Open con `Not started` / `1 of 5 answered`, `Start` y `Continue`.
  - `My results`.
- **Formulario:**
  - Etiquetas `You review as: Peer`, `Anonymous to Cassi` y `Due Dec 31`.
  - Escala con etiquetas, comentario, panel de evidencias y `+ Add evidence by link`.
  - Se ve bien a 420 px.
- **Insights generales:** `Last 3 reviews`, `All teams`, KPIs con variación, competencias, evidencias y equipos.
- **Settings:** `HR admin group`.
- **Consola:** sin errores propios de la app; solo CSP `report-only` del host y un 400 del panel de Rovo.
- **Seguridad:**
  - Los 28 resolvers tienen guardia en backend.
  - Manager limitado a sus reportes.
  - Sin `accountId` de autor peer en DTO ni logs.
  - SQL parametrizado; enlaces solo `http(s)` sin credenciales y sin SSRF.
  - Sin `egress`.
- **Reglas de `AGENTS.md`:**
  - Sin `any` nuevo, `style={}` ni colores hex.
  - `cssMap` local.
  - `domain` limpio.
  - Cálculos en backend.

Capturas de esta revisión: `.playwright-mcp/audit-*.png` (carpeta ignorada por git).
