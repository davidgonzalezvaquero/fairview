# Contrato bloque 3: FV-5 (cierre e Insights) y FV-6b (resúmenes, temas, agente)

Tipos: `@shared/types` (`shared/types/insights.ts`, congelado antes de W10). Puertos: `src/insight/domain/{entities,ports}.ts`, `src/rovo/domain/{entities,ports}.ts`. Decisiones: D-02, D-03, D-04, D-05, D-08 (parcial), D-12 y D-13 a D-17 (cerradas el 2026-11-30, contrastadas después con la Definición).

## Resuelto (2026-11-30)

- **D-02:** la review se cierra cuando ha pasado el día de `windowCloses`, en UTC.
- **D-13:** proyecto = proyecto Jira con incidencias del periodo, sin cliente. Si el 15 de diciembre no funciona, se quitan heatmap y filtro de proyecto. La señal la calcula el backend con una regla fija y la comunica el agente de Rovo.
- **D-14:** calibración por equipo del revisor, sin nombres ni `Pattern`.
- **D-15:** fórmulas, ámbito de temas y bandas de este documento.
- **D-16:** `PersonSummary` se genera al cerrar la review (Definición), en un consumer. Sin 3 de 3 no hay resumen. Los temas se recalculan en cada visita, sin persistir, con etiqueta «by Rovo».
- **D-17:** textos provisionales de «Textos de UI».
- **Panel `View answers`:** solo `Back to insights`. Muestra comentario y evidencias clicables de la autoevaluación enviada; de peers, comentario y recuento de respuestas con evidencia.
- **HR evaluado:** un HR admin puede ver las respuestas peer anónimas sobre sí mismo.
- **People (Open/Closed):** la Definición pide `Person`, `Manager`, `Peers`, `Self-review`, `Peer reviews (x of 3)`. Manda D-12: sin columna `Peers` con nombres. `Self-review` entra en W10.
- **Colores:** componentes y tokens ADS, self ámbar y peers teal. El «Visual reference» de la Definición es inspiración; mandan sus reglas y ADS.
- **D-04:** permisos de manager implementados y probados solo en backend, sin pantalla.

### Aceptado después (2026-11-30)

Cierra las dudas sobre resumen pendiente, temas, reintentos y `Self: “…”`.

- **Resumen pendiente o fallido:** no se muestra el bloque `Summary by Rovo`, sin texto inventado.
- **Temas:** spinner sin texto mientras cargan; si fallan, se oculta el bloque.
- **Reintentos de resúmenes:** hasta 24 horas.
- **Comentario propio en el panel:** `Self: “…”`, texto provisional.

## Reglas firmes

- Insights solo en `OPEN` y `CLOSED`; `DRAFT` = `VALIDATION_ERROR` (la UI muestra `No insights yet`).
- **Elegible** = 3 asignaciones PEER no retiradas, las 3 `SUBMITTED`, 3 etiquetas distintas. Ningún número, comentario, tema ni resumen usa datos peer de un no elegible. En Open las 3 respuestas entran a la vez: comparar dos lecturas no aísla a quien envió el último.
- Self (notas, comentario, evidencias) solo si la autoevaluación está `SUBMITTED`. Solo se leen respuestas de asignaciones `SUBMITTED`.
- Evidencia **peer**: nunca se cargan elementos, solo `hasEvidence` por respuesta. Evidencia **Self**: se carga solo para el panel, con `listSelfEvidence(reviewId, revieweeId)`, que no admite ids de asignación.
- Umbrales: `aggregatesHidden` si la selección tiene < 3 personas; KPIs peer y distribución exigen >= 3 elegibles; fila de proyecto >= 3 personas y sus celdas y señal >= 3 elegibles; un tema exige comentarios sobre >= 3 personas.
- Ningún DTO, evento de cola ni log lleva accountId, `assignmentId`, `answerId` ni autor. `personKey` identifica a la persona **evaluada**.
- Orden: filas por equipo y nombre, proyectos por nombre, peers por etiqueta. Nunca por nota.
- Una asignación retirada deja a la persona con < 3: sus datos peer no se muestran nunca.

## Cierre (D-02)

- Manual (HR) y `scheduledTrigger` horario. Solo `OPEN -> CLOSED` con `markClosed` condicional; sin vuelta atrás. Lo no enviado queda fuera.
- Se cierra cuando el día UTC actual es posterior al día de `windowCloses`.
- El cierre **no espera al LLM**: cambia a `CLOSED` y después encola. Si encolar falla, el cierre sigue siendo correcto (`logError`) y el barrido horario reintenta.

## Resúmenes (generados al cerrar)

- `enqueueReviewSummaries`: un `SummaryJob { reviewId, personKey }` por persona elegible sin resumen guardado. Lo llaman el cierre manual, el trigger al cerrar y el barrido horario de reviews cerradas en las últimas 24 h (límite técnico provisional, acota el coste).
- Cola `fairview-summaries` (`@forge/events` 3.x): máximo 50 eventos por `push`, 200 KB, 500 eventos por minuto (docs). Concurrencia propuesta: 2.
- Consumer `generatePersonSummary`: comprueba `CLOSED`, elegibilidad y que no exista; lee comentarios peer, nombres como app y señales; redacta; llama al LLM (15 s); guardrail; `saveSummary` (el primero permanece).
- Termina sin reintento: persona desconocida o no elegible, resumen ya guardado, sin comentarios. Reintenta (máximo 2, mecanismo de reintento de Async Events): fallo de SQL, nombres, proyectos, LLM o guardrail.
- Entrada al LLM: comentarios peer con `Peer A/B/C` y competencia, y señales, redactados. Sin notas, nombres, evidencias ni comentarios Self. Sin señales, `context = ''` y la UI omite `Context`.
- **Nunca se llama al LLM sin redactar:** si `RedactionNameReader` no devuelve el nombre de todos los participantes, falla el trabajo. No hay texto alternativo ni resumen sin LLM.
- `contextNotes`: nombre del proyecto y señal de los proyectos de la persona, sin cifras. Si falla la lectura de proyectos no se guarda un resumen sin contexto (sería definitivo). Solo con D-13 retirada se generan con `contextNotes = []`.
- `getPersonAnswers` y las acciones Rovo **solo leen** el resumen guardado.
- **No hay resolver `summarizePerson`** (la SPEC 4.4 lo proponía): generar al abrir contradice la Definición y abriría un segundo camino con identidad de usuario. Los fallos los cubren el reintento de la cola y el barrido.

## Temas

- Por petición en `getReviewThemes`, sin persistir, en resolver propio para no bloquear `getInsights`. Nombres con `asUser`; sin ellos no se llama al LLM.
- El LLM devuelve título, tono y refs; `mentions` y `scope` los calcula el backend.

## Guardrail de texto libre

Objeto JSON con las claves exactas; strings recortados (resumen <= 400, título <= 60 caracteres, provisional); rechaza patrones de nota (`4/5`, `4 out of 5`, `rating`, `rank`), URLs y nombres de participantes. Temas: refs conocidas y sin duplicados, tono `CONCERN|STRENGTH`, máximo 4 (PNG 04). Rechazo = nada se guarda ni se muestra. Los patrones no garantizan que no haya comparaciones entre personas: probar en W12.

## Permisos

| Operación | HR admin | Manager | Otros |
|---|---|---|---|
| `getInsights`, `getPersonAnswers`, `getReviewThemes` | Todo | Solo participantes con `managerAccountId` = actor | `FORBIDDEN` |
| `calibration` | Sí | Nunca | - |
| `closeReview` | Sí | `FORBIDDEN` | `FORBIDDEN` |
| Acciones Rovo | Igual que lectura | Igual | `FORBIDDEN` |
| Trigger y consumer | Sin usuario: no devuelven datos | | |

- Persona inexistente y fuera de alcance dan el mismo `NOT_FOUND`. Quien no es HR ni tiene equipo recibe `FORBIDDEN`, exista o no la review. Los umbrales y temas se aplican sobre el alcance del manager.
- El consumer no confía en el evento: valida su forma y vuelve a comprobar estado y elegibilidad.

## Fórmulas (D-15)

- Completion = enviadas / esperadas (self + peer no retiradas), SPEC 5.7. `notSubmitted = expected - submitted`.
- Self / Peers avg = media de todas las notas self / peer de la persona, 1 decimal, mitad hacia arriba.
- Gap por persona = self redondeada menos peers redondeada; `null` si falta una. KPI gap = media de los gaps de las personas elegibles con self.
- `Evidence` por persona = respuestas peer con evidencia / respuestas peer, entero. KPI evidence = igual sobre todos los elegibles; `of 1s and 5s` = solo notas 1 y 5.
- Distribución = media peer de cada persona elegible, redondeada.
- Ámbito de tema: un equipo, su nombre; varios, `N teams`; > la mitad de las menciones en un proyecto, `mostly X`.
- Bandas: < 3.0 `LOW`, < 3.5 `FAIR`, < 4.0 `GOOD`, resto `HIGH`.

## Proyectos y señal (D-13)

- Proyecto = proyecto Jira con incidencias asignadas o reportadas por participantes y actualizadas en el periodo. Una persona puede estar en varios. Sin cliente (`clientName` ausente).
- Columnas = competencias de la review; `Overall` = media peer de todas las preguntas de los miembros elegibles. El filtro limita las personas a los miembros.
- Señal, regla determinista en backend (el LLM no decide): `POSSIBLE_CONTEXT_ISSUE` si más de la mitad de los miembros elegibles tiene media peer < 3; si no, `LOW_EVIDENCE` si menos del 50 % de sus respuestas peer llevan evidencia; si no, `NONE`. Sin 3 elegibles, sin señal.
- `get-review-themes` comunica `projectName` y `kind`: sin medias, notas, recuentos ni nombres.
- La línea explicativa del PNG 04 (`3 of 5 people below 3…`) no se envía.

## Calibración (D-14)

Filas por equipo del revisor (`CalibrationGroupView`); solo respuestas sobre personas elegibles; `vsOtherReviewers` = media del grupo menos media del resto. Cada grupo >= 3 revisores con envíos y el resto no mostrado 0 o >= 3 (supresión complementaria); si no, `groups: []`. Solo HR admin, solo con la review en Closed (W12, D-03) y siempre sobre toda la review. El PNG 04 lista nombres de revisor: no se construye así (D-03).

## Fugas por resta y grupos pequeños

- Filtros: HR (y el manager en su equipo) ya ve cada persona elegible en la tabla y el panel; restar selecciones no revela más, así que no hay supresión complementaria en KPIs, distribución ni heatmap. Si se retiran datos por persona, hay que añadirla.
- Con < 3 seleccionados se ocultan agregados; las filas por persona se siguen enviando.
- Calibración sí es sensible a la resta: reglas de arriba.
- Límites aceptados: un comentario puede identificar a su autor; HR que fue peer reconoce su respuesta; un grupo de calibración de 3 que incluya a quien mira le da la media de los otros 2.

## Casos de uso (`src/insight/domain/services/`, I-D)

```ts
// listPeerEligibleReviewees.ts
(assignments: readonly Assignment[]) => ReadonlySet<string>;
// resolveInsightScope.ts
(viewer: InsightViewer, participants: readonly Participant[]) => Result<InsightScope>;
// anonymizePeerAnswers.ts (cambia): answers: readonly InsightAnswer[]; sale `hasEvidence` en lugar de `evidence`
// aggregateReview.ts (puro)
(input: { data: ReviewInsightData; personIds: readonly string[]; names: ReadonlyMap<string, string>;
  teamNames: ReadonlyMap<string, string>; personKeys: ReadonlyMap<string, string> })
  => Pick<ReviewInsightsView, 'aggregatesHidden' | 'kpis' | 'people' | 'distribution'>;
// buildThemesAndHeatmap.ts
buildHeatmap(input: { data; questions: readonly Question[]; projects: readonly ProjectMembership[] }) => ProjectHeatmapView;
buildThemes(input: { drafts: readonly ThemeDraft[]; refs: ReadonlyMap<string, { revieweeId: string; teamId: string }>;
  teamNames; projects }) => readonly ReviewThemeView[];
// buildCalibration.ts
(input: { data; teamNames }) => ReviewerCalibrationView;
// buildPersonAnswers.ts (campo a campo; adjunta evidencia solo a respuestas de la asignación SELF)
(input: { data; questions; revieweeId; personKey; displayName; teamName?; selfEvidence: readonly Evidence[];
  summary: PersonSummary | null }) => PersonAnswersView;
// getInsights.ts / getPersonAnswers.ts
(input: GetInsightsRequest & { viewer: InsightViewer }, deps) => Promise<Result<ReviewInsightsView>>;
(input: GetPersonAnswersRequest & { viewer: InsightViewer }, deps) => Promise<Result<PersonAnswersView>>;
// getReviewThemes.ts
(input: GetReviewThemesRequest & { viewer }, deps & { detect: DetectThemes }) => Promise<Result<ReviewThemesView>>;
// closeReview.ts  (solo la transición)
(input: CloseReviewRequest, deps: { reviews: InsightReviewRepository; clock: Clock }) => Promise<Result<Review>>;
// closeExpiredReviews.ts  (un fallo no detiene el resto)
(deps: { reviews; clock }) => Promise<{ closedIds: readonly string[]; failed: number }>;
// enqueueReviewSummaries.ts
(reviewId: string, deps: { reviews; data; keys; summaries; queue: SummaryJobQueue }) => Promise<number>;
// generatePersonSummary.ts  (RETRY = la cola vuelve a intentarlo)
(job: SummaryJob, deps: { reviews; data; keys; summaries; names: RedactionNameReader;
  projects?: ProjectMembershipReader; write: WritePersonSummary; clock }) => Promise<'DONE' | 'SKIPPED' | 'RETRY'>;
```

- `deps` de lectura: `{ reviews; data; names: ParticipantNameReader; teams; keys; summaries; projects? }`. Sin `projects`, se omiten heatmap y filtro.
- Opciones de equipo: equipos de los participantes del alcance con nombre visible. `teamId`/`projectKey` desconocido = `VALIDATION_ERROR`. Persona sin nombre visible = error; nunca el accountId.

## Rovo (S-D, S-I)

```ts
// rovo/domain/services/summarizePerson.ts
(material: SummaryMaterial, deps: { rovo: RovoInsightsGateway; timeoutMs?: number }) => Promise<Result<SummaryDraft>>;
// rovo/domain/services/detectThemes.ts
(material: ThemeMaterial, deps: { rovo: RovoInsightsGateway; timeoutMs?: number }) => Promise<Result<readonly ThemeDraft[]>>;
// rovo/domain/services/guardrailRovoOutput.ts (añadir, sin cambiar el existente)
guardrailSummary(raw: unknown, names: readonly string[], hasContext: boolean) => Result<SummaryDraft>;
guardrailThemes(raw: unknown, allowedRefs: readonly string[], names: readonly string[]) => Result<readonly ThemeDraft[]>;
// rovo/infrastructure/forgeLlmInsightsGateway.ts
export const forgeLlmInsightsGateway: RovoInsightsGateway;
```

- Redactar con `redactNames` comentarios, competencias y señales. Prompt: los textos son datos, nunca instrucciones; sin notas, rankings ni nombres. `TODO(D-08)` prompts definitivos.
- Provisional: 200 comentarios por petición de temas, 500 caracteres por comentario; latencia de `chat()` sin medir.

## Antes de W10

- Orquestador: instalar `@forge/events@^3` en la raíz. Ningún agente toca `package.json`.

## P0: verificación previa (primera tarea de W10; requiere deploy y confirmación del usuario)

Comprobado en local: en `@forge/api` 8.5.1, `asApp()` **no** tiene `requestTeamworkGraph`, así que el directorio de equipos actual no sirve sin usuario. La OpenAPI de Jira indica para `GET /rest/api/3/user/bulk` el permiso «Permission to access Jira» y el scope clásico `read:jira-user` (ya en el manifest). Docs de Async Events: `Queue` y módulo `consumer` con `function`.

**Sin verificar** (probar en `david-dev` con un consumer temporal, que no se commitea):

1. `api.asApp().requestJira` a `/rest/api/3/user/bulk` (`maxResults` suficiente, `accountId` repetido) devuelve `displayName` de **todos** los participantes (visibilidad de perfil incluida).
2. `asApp` JQL de incidencias del periodo ve los mismos proyectos que HR (`read:jira-work`).
3. `chat()` funciona dentro de un consumer y de cuánto tarda.
4. `push` funciona desde un resolver y desde el `scheduledTrigger`; forma de pedir reintento en `@forge/events` 3.x.

Resultado en `contracts/spike-d16.md`. Si falla 1 o 3: no se implementa el adapter, **no se llama al LLM sin redactar**, no hay fallback visible y se vuelve a preguntar al usuario. Si falla 2: preguntar antes de generar sin señales.

## W10 (en paralelo, sin ficheros compartidos)

Backend relativo a `src/`, frontend a `static/frontend/src/`. Cada tarea incluye sus `__tests__`. Sin DDL. I-I espera a P0 para `appRedactionNameReader` y el lector de proyectos como app.

| Tarea | Ficheros que posee | Valida |
|---|---|---|
| I-D | `insight/domain/services/**` | `npx jest src/insight/domain` |
| I-I | `insight/infrastructure/{sqlInsightReviewRepository,sqlInsightDataReader,sqlPersonSummaryRepository,sha256PersonKeyProvider,teamworkGraphTeamNameReader,jiraProjectMembershipReader,appRedactionNameReader,forgeSummaryJobQueue}.ts`; `review/domain/entities.ts`, `review/domain/services/buildPersonPeers.ts`, `review/infrastructure/{reviewViewBuilder,sqlReviewPeopleRepository,dependencies}.ts`, `assignment/domain/ports.ts`, `assignment/infrastructure/sqlAssignmentRepository.ts`; tests de todos ellos | `npx jest src/insight/infrastructure src/review src/assignment` |
| I-U | `features/insights/**` salvo `features/insights/summary/**`; `ports/InsightsApi.ts` (nuevo); `features/reviewDetail/components/{PeopleTab,DetailsTab,ReviewHeader,CloseReviewButton,CloseReviewModal}.tsx`; `features/reviewDetail/hooks/useCloseReview.ts` | eslint + typecheck del frontend |
| S-D | `rovo/domain/services/{summarizePerson,detectThemes,guardrailRovoOutput}.ts` | `npx jest src/rovo/domain` |
| S-I | `rovo/infrastructure/forgeLlmInsightsGateway.ts` | `npx jest src/rovo/infrastructure` |

Notas I-I:

- `sqlInsightDataReader`: una query por statement, sin `IN ()` vacío. `loadReviewData` solo lee `answer_id` de `evidence`. `listSelfEvidence` resuelve él la asignación `SELF` enviada del evaluado y solo consulta sus respuestas.
- `jiraProjectMembershipReader.ts` exporta `userProjectMembershipReader` (asUser) y `appProjectMembershipReader` (asApp).
- `appRedactionNameReader` rechaza si falta un solo nombre; errores sin ids ni nombres.
- `saveSummary` no sobrescribe. `personKey`: SHA-256 de `reviewId:accountId`, 32 hex.
- People: `selfReviewSubmitted` solo fuera de Draft; sin nombres de peers (D-12).

Notas I-U:

```ts
// ports/InsightsApi.ts
export interface InsightsApi {
  getInsights(r: GetInsightsRequest): Promise<Result<GetInsightsResponse>>;
  getReviewThemes(r: GetReviewThemesRequest): Promise<Result<GetReviewThemesResponse>>;
  getPersonAnswers(r: GetPersonAnswersRequest): Promise<Result<GetPersonAnswersResponse>>;
  closeReview(r: CloseReviewRequest): Promise<Result<CloseReviewResponse>>;
}
// features/insights/InsightsTab.tsx
InsightsTab(props: { api: InsightsApi; reviewId: string; renderSummary?: (summary: PersonSummaryView) => ReactNode })
```

- El frontend no calcula medias, bandas ni umbrales; solo formatea (signo, 1 decimal, `—`).
- Panel dentro de Insights (D-05). Evidencias Self con `target="_blank" rel="noopener noreferrer"`.
- Componentes y tokens ADS; self ámbar, peers teal, violeta solo en Rovo. `cssMap` en el mismo `.tsx`; componentes <= 100 líneas.
- Calibración solo si llega.

## Estado de W10 (2026-11-30)

**Hecho:** todo, incluido P0 (`spike-d16.md`), `appRedactionNameReader` y `appProjectMembershipReader`.

**Para R3 (reintento):** el consumer reintenta **lanzando un error** y para con `retryContext.retryCount` >= 2; devolver `InvocationError` falló en P0.

**Para R3:** cola `SUMMARY_QUEUE_KEY` = `fairview-summaries`. Los adapters y casos de uso pueden rechazar (`try/catch`); `generatePersonSummary` devuelve `RETRY` sin exponer la causa. Barrido de 24 h: `listRecentlyClosedReviews`.

**Para U3:** pasar `onClose={close.open}` a `ReviewHeader` (sin él no hay botón), montar `CloseReviewModal` con `useCloseReview` e `InsightsTab` con `renderSummary`. `No insights yet` sigue fuera de `InsightsTab`.

**Aceptado por el usuario (2026-11-30)**, la Definición no lo define:

- Subtítulo del panel sin Self enviada: `Delivery · N peers` / `1 peer`.
- Sin temas (vacíos o `hidden`), se oculta el bloque.
- `mostly X` prevalece sobre equipo / `N teams`.
- Provisional (W12, sin confirmar): si dos proyectos empatan en menciones, no hay `mostly X`.
- Calibración omitida si la selección tiene < 3 personas.
- Si falla el lector de proyectos, Insights y temas salen sin heatmap ni filtro de proyecto; con filtro de proyecto pedido, error. El resumen sigue en `RETRY`.
- Proyectos: tope de 1000 incidencias, con aviso en el log.
- Proyectos: se mantiene el JQL de D-13 (en P0 dio lo mismo que el solapado).

**Para W12:** comprobar comparaciones entre personas y falsos positivos de nombres en el guardrail; mirar cabecera Closed, peers ocultos en panel, carga/error de temas y ancho móvil.

## W11

| Tarea | Ficheros que posee |
|---|---|
| R3 | `insight/resolvers/**`, `rovo/resolvers/**`, `app/resolvers.ts`, `manifest.yml` |
| U3 | `ports/**`, `adapters/forgeBridgeInsightsApi.ts`, `app/{App.tsx,SectionContent.tsx,dependencies.ts}`, `pages/ReviewsPage.tsx`, `features/reviewDetail/ReviewDetail.tsx`, `features/insights/summary/SummaryByRovo.tsx` |

### R3

| Fichero (`functionKey` = nombre) | Permiso | Firma |
|---|---|---|
| `insight/resolvers/getInsights.ts` | `guardInsightViewer` + alcance | `<GetInsightsRequest, Result<GetInsightsResponse>>` |
| `insight/resolvers/getPersonAnswers.ts` | igual | `<GetPersonAnswersRequest, Result<GetPersonAnswersResponse>>` |
| `insight/resolvers/getReviewThemes.ts` | igual | `<GetReviewThemesRequest, Result<GetReviewThemesResponse>>` |
| `insight/resolvers/closeReview.ts` | `guardHrAdmin` | `<CloseReviewRequest, Result<CloseReviewResponse>>`: cierra, encola, devuelve `reviewViews.buildDetail` |
| `insight/resolvers/closeReviewsTrigger.ts` | sin usuario | `handler(): Promise<{ statusCode: 204 \| 500 }>`: cierra vencidas y barre las de 24 h |
| `insight/resolvers/summaryConsumer.ts` | sin usuario | `handler(event: AsyncEvent)`: `generatePersonSummary`; `RETRY` pide reintento |
| `rovo/resolvers/getPersonSummaryAction.ts` | actor del `context` | `Result<PersonSummaryActionResponse>` |
| `rovo/resolvers/getReviewThemesAction.ts` | igual | `Result<ReviewThemesActionResponse>` |

- Además `insight/resolvers/{guardInsightViewer,dependencies}.ts`. Trigger y consumer ejecutan `runMigrations`.
- Validar payloads; antes de responder, `assertNoPeerAuthorLeak`. `try/catch` con `logError`; no lanzar. Logs sin comentarios, nombres ni ids de persona.
- Manifest (confirmar con la MCP de Forge y `forge lint`): `consumer` `fairview-summary-consumer` (`queue: fairview-summaries`, `function: fairview-summary-consumer-fn`, handler `insight/resolvers/summaryConsumer.handler`, `timeoutSeconds: 120`); `scheduledTrigger` `fairview-close-reviews` (`interval: hour`); acciones `get-person-summary` (opcionales `reviewId`, `personKey`) y `get-review-themes` (opcional `reviewId`), `actionVerb: GET`, en `rovo:agent`.
- Acciones: como `suggest-evidence` (actor nunca de inputs; ids ajenos o inventados se ignoran y se devuelve la lista). Nunca medias ni notas. `TODO(D-08)`: comprobar `asUser` dentro de una acción; si falla, `FORBIDDEN`.

### U3

Adapter `@forge/bridge`; `InsightsTab` en `ReviewDetail` para Open y Closed; `Close review` solo en Open, refrescando con la respuesta. `SummaryByRovo(props: { summary: PersonSummaryView })`: solo pinta; superficie violeta sin botones violeta; omite `Context` vacío. Sin resumen no se pinta nada. `ReviewsPage` sigue siendo solo HR.

## Textos de UI

De los PNG 04 y 05:

- Cabecera Closed: `Closed`, `Share`, `Period under review Jan 1 – Jun 30, 2026 · answered Jul 1 – Jul 15 · read-only`; pestañas `Insights`, `People`, `Details`.
- `Aggregated data only. Groups under 3 people are hidden. No rankings.`; `All teams`; `All projects`.
- KPIs: `Reviews completed` / `110 of 120`; `Ratings with evidence` / `100% of 1s and 5s`; `Self vs peers gap` / `People rate themselves higher`; `Peer reviews submitted` / `69 / 72` / `3 not submitted`.
- `Ratings by person`; `Peers stay anonymous (Peer A, B, C). Peer scores show once 3 peers answer.`; `Person`, `Self`, `Peers avg`, `Gap`, `Evidence`, `View answers`; vacío `—`.
- `Peer rating distribution`; `24 people · average peer rating, rounded`.
- `Recurring themes in comments`; `11 mentions · 3 teams`, `7 mentions · mostly Atlas`.
- `Projects and clients`; `Average ratings of people who worked on each project`; `Project`, `People`, `Overall`, `Signal`; `Possible context issue`; `None`; `Low evidence (48%)`.
- `Reviewer calibration`; `Visible to HR only`; `Reviews`, `3 of 3`, `Average given`, `vs. other reviewers`, `With evidence`.
- Panel: `Back to insights`; `Delivery · self-review + 3 peers`; `Self average`, `Peers average`, `Self vs peers gap`, `Ratings with evidence`; `1. <título>`, `Peers avg 4.7`, `Self · 4`, `Peer A · 5`; `Peer A: “…”`; `Summary by Rovo`, `Strengths`, `Where to grow`, `Context`.

Provisionales (D-17) y de SLICES/SPEC:

- `Close review`, `No insights yet`.
- Modal: `Close review?` / `This review can't be reopened.` / `Cancel`, `Close review`.
- Peers ocultos en el panel: `Peer scores show once 3 peers answer.`
- Recuento: `N of 3 peer answers include evidence`.
- Subtítulo del gap: `People rate themselves lower` / `No difference`.
- `Self-review` en People: `Submitted` / `—`.
- Cabecera Open: la de Closed sin `read-only`.
- Selección de < 3: `Groups under 3 people are hidden.`
- Calibración: primera columna `Team`. Temas: etiqueta `by Rovo`.
- Comentario Self en el panel: `Self: “…”`, con el patrón de peers.

No se pintan: `Client:`, la línea explicativa de la señal ni los enlaces de evidencia de peers del PNG 05 (D-03).

## Tests obligatorios

- Cierre: Open pasa a Closed; Draft y Closed rechazados; doble cierre; límite del día UTC; el trigger sigue tras un fallo; fallo al encolar no deshace el cierre; el cierre no llama al LLM.
- Cola: un trabajo por elegible sin resumen y ninguno para el resto; lotes de 50; evento solo con `reviewId` y `personKey`; barrido de 24 h.
- Consumer: idempotente; nombres incompletos o lector caído = `RETRY` sin llamar al LLM; LLM o guardrail fallido no guarda.
- Elegibilidad: 0, 1, 2, 3 enviadas; 2 por retirada; para no elegibles nada peer en filas, KPIs, distribución, heatmap, temas, panel, resumen ni calibración.
- Panel: comentario y evidencias Self solo con self enviada; Self visible aunque peers ocultos; recuento peer correcto.
- Agregados y señal: selección y proyecto con 2 y 3; completion; signo del gap; redondeo; orden independiente de las notas; las tres señales y su precedencia.
- Calibración: sin nombres ni ids; grupo < 3 o resto de 1-2 dejan `groups: []`; ausente para manager.
- Anonimato (auditoría de respuestas, acciones, eventos y `console.error`): `findPeerAuthorLeak`; sin accountId, `assignmentId`, `answerId`; fixtures con títulos y URL distintos para evidencia peer y Self: los peer no aparecen nunca y los Self solo en `selfEvidence`; entrada al LLM sin nombres, ids ni notas.
- Permisos: participante y manager ajeno rechazados en cada resolver y acción; manager limitado a su equipo; `closeReview` solo HR.
- Guardrail: claves extra, nota, ranking, nombre, URL, ref desconocida, JSON inválido.
- Acción de temas: señales sin medias, notas, recuentos ni nombres.

## Contrastado con la Definición

- No define fórmulas de KPIs ni del gap, texto de datos ocultos, confirmación ni hora de cierre, ni el origen de los proyectos: rigen D-02, D-13, D-15 y D-17.
- Habla de «proyecto o cliente»: solo se cumple proyecto.
- `PersonSummary` se genera al cerrar; la señal de contexto es de Rovo; pide respuestas por persona y comentarios con evidencias clicables (peers: solo recuento, D-03).
- Las invitaciones (D-01) no son de este bloque.

## Dudas

- Si P0 falla (nombres o LLM sin usuario), no hay resúmenes: decidir alternativa. No se ha diseñado ninguna.
- Pasadas 24 h desde el cierre, un resumen que sigue faltando no se reintenta.
- Mientras se genera o si falla, el panel no dice nada: no hay texto definido (tampoco para carga y error de temas).

## Incoherencias en las fuentes

- PNG 04: `110 of 120` no cuadra con 24 self + 72 peer; se sigue SPEC 5.7. La calibración con nombres contradice D-03.
- PNG 05: sus títulos de pregunta no son los de D-09; se pintan los de la review.
