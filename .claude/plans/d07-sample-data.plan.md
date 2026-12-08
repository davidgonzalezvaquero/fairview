# Plan D-07: datos de ejemplo dentro de la app

Autor: `architect`, 2026-12-08. Especificación: `docs/DECISIONS.md`, sección «D-07 — Datos de ejemplo dentro de la app» (opción B, con las 4 respuestas del usuario). No hay código de producto escrito. Todo lo que D-07 y el código no resuelven está en la sección 10 («Dudas»); no se ha decidido.

Leyenda: [V] verificado en el código o los tipos locales; [P] propuesta del arquitecto, derivada de D-07; [D] duda para el usuario (sección 10).

## 0. Alcance

Cubre: sección *Sample data* en `Settings` (`Add sample data`, `Remove sample data`, aviso sin equipo de 4+), dos reviews de ejemplo (una Closed con respuestas, una Open con tareas reales de quien carga), aislamiento, y la pregunta del evento de instalación.
Fuera: carga al instalar (conclusión en la sección 8: solo botón), personas ficticias (opción C descartada), sincronización posterior, migrar los datos actuales de `one-atlas-aklz` (respuesta 4).

Decisiones abiertas que afectan: ninguna sin cerrar. D-07 está cerrada en lo decidido; lo no decidido va como [D].

## 1. Migración SQL

Ficheros: `src/shared/infrastructure/sql/schema.ts` y `migration.ts`.

[V] Las migraciones son constantes `CREATE_*` en `schema.ts`, encoladas con nombre `vNNN_...` en un único `migrationRunner` (`migration.ts`); la última es `v014_create_closed_notices_table`. El runner recuerda lo ya aplicado; `runMigrations()` se llama desde el trigger horario y desde los guards.

```ts
// schema.ts
/** D-07: reviews loaded as sample data. Not a business state. 0 for every existing row. */
export const ADD_REVIEWS_IS_SAMPLE_COLUMN =
  `ALTER TABLE reviews ADD COLUMN is_sample BOOLEAN NOT NULL DEFAULT 0`;

// migration.ts
.enqueue('v015_add_reviews_is_sample', ADD_REVIEWS_IS_SAMPLE_COLUMN)
```

Notas:
- NO tocar `CREATE_REVIEWS_TABLE` (v001): una instalación nueva ejecuta v001 y después v015; si v001 ya llevase la columna, v015 fallaría por columna duplicada. `ALTER ... ADD COLUMN IF NOT EXISTS` no se asume en Forge SQL: la idempotencia la da el runner.
- Sin índice (tabla pequeña, baja cardinalidad).
- No hacen falta columnas en otras tablas: `questions`, `participants`, `assignments`, `person_summaries`, `review_themes`, `closed_review_notices` cuelgan por `review_id`; `answers` y `evidence` cuelgan de `assignments` (como en el borrado de Draft, `sqlReviewRepository.ts`).
- El «propietario» de un sample (quien lo cargó) es `reviews.created_by` [V: ya existe y no sale de backend, `reviewViewBuilder.toBaseView` lo elimina]. No se añade columna.
- `sqlReviewRepository`: añadir `is_sample` al `SELECT_REVIEWS` y a `toReview` (`isSample: Boolean(Number(row.is_sample))`; el `UPSERT_REVIEW` no la toca, así que `saveDraft` nunca crea ni cambia un sample).

## 2. Contrato

### 2.1 Tipos compartidos

`src/shared/types/domain.ts` (modificar): en `Review` añadir

```ts
/** D-07: loaded as sample data. Absent means a real review. */
readonly isSample?: boolean;
```
Opcional para no tocar todas las fixtures de tests. `ReviewBaseView = Omit<Review,'createdBy'> & ...` lo hereda: llega a `ReviewSummaryView` y `ReviewDetailView` sin más cambios. No identifica a nadie (D-03 intacto).

`src/shared/types/sampleData.ts` (nuevo) y una línea `export * from './sampleData';` en `index.ts`:

```ts
/** A team the Jira admin can load sample data from. Only teams with enough people. */
export interface SampleTeamOption {
  readonly id: string;
  readonly name: string;
  readonly memberCount: number;
}

export interface SampleDataStatusResponse {
  /** Teams with at least `minTeamSize` members, by name. Empty: the screen shows the warning. */
  readonly teams: readonly SampleTeamOption[];
  /** Always 4 (D-07, answer 2). Calculated in the backend; the UI never compares sizes. */
  readonly minTeamSize: number;
  /** Sample reviews stored now (2 per loaded set). */
  readonly sampleReviewCount: number;
}

export interface AddSampleDataRequest {
  /** Jira Team chosen by the person who loads the data. */
  readonly teamId: string;
}

export interface AddSampleDataResponse {
  /** Reviews created by this call (2). */
  readonly reviewsCreated: number;
  /** People in the loaded team. */
  readonly peopleCount: number;
}

export interface RemoveSampleDataResponse {
  readonly reviewsRemoved: number;
}
```
`EmptyRequest` ya existe para status y remove. Ningún DTO lleva `accountId`, `assignmentId` ni datos por persona.

### 2.2 Resolvers nuevos (`Result<T>`, nunca lanzan, `logError` antes de devolver el error)

Registrar en `src/app/resolvers.ts` (mapa `handlers`) y en el frontend con `invoke`.

| Resolver (functionKey) | Request | Response | Permiso |
| --- | --- | --- | --- |
| `getSampleDataStatus` | `EmptyRequest` | `Result<SampleDataStatusResponse>` | `guardJiraAdmin` |
| `addSampleData` | `AddSampleDataRequest` | `Result<AddSampleDataResponse>` | `guardJiraAdmin` |
| `removeSampleData` | `EmptyRequest` | `Result<RemoveSampleDataResponse>` | `guardJiraAdmin` |

Permiso [V]: `src/identity/resolvers/guardJiraAdmin.ts` (`identity.isJiraAdmin`, permiso `ADMINISTER`), el mismo de `getSettings` y `setHrGroup`. HR admin sin ser administrador de Jira recibe `FORBIDDEN`. El menú `settings` solo sale a `JIRA_ADMIN` [V `resolveMenuForUser.ts`].
No se reutiliza `listTeams` porque exige `guardHrAdmin`, y un administrador de Jira no es necesariamente HR admin cuando hay grupo guardado (D-06).

Errores de `addSampleData` (códigos de `Result` existentes): `VALIDATION_ERROR` (equipo inexistente o con menos de 4 personas; `teamId` no es string), `INTERNAL_ERROR` (señales o escritura fallidas; mensaje sin ids). Los textos de error visibles son [D].

### 2.3 Cambios de puertos del dominio existente (el compilador obliga a decidir en cada llamada)

```ts
// src/review/domain/ports.ts
export type SampleScope =
  | { readonly kind: 'NONE' }                          // real reviews only
  | { readonly kind: 'ALL' }                           // real and sample
  | { readonly kind: 'OWNED_BY'; readonly accountId: string }; // real + samples loaded by that person

export interface ListReviewsQuery {
  readonly status?: ReviewStatus;
  /** Required: every reader decides. No default, so a new reader cannot leak samples by omission. */
  readonly samples: SampleScope;
}
// ReviewRepository.listReviews(query: ListReviewsQuery)   // query deja de ser opcional
```
```ts
// src/insight/domain/ports.ts  (InsightReviewRepository)
listReviewsByStatus(status: 'OPEN' | 'CLOSED', samples: SampleScope): Promise<readonly Review[]>;
```
`getReview(id)` NO filtra: HR necesita abrir un sample por id. Cada lector por id aplica `isReviewVisibleTo` (sección 4).

## 3. Entidad nueva y casos de uso

Nueva entidad `src/sample/` (el caso de uso toca review, participant, assignment, answer, evidence e insight; ninguna de ellas es su dueña). Actualizar `src/README.md` y `AGENTS.md` §4.1 (lista de entidades) al implementarla [P, confirmar].

### 3.1 Puertos (`src/sample/domain/ports.ts`)

```ts
import type { Answer, Assignment, Evidence, Participant, Question, Review } from '../../shared/types';

/** Everything of one loaded set: two reviews. */
export interface SampleDataSet {
  readonly reviews: readonly Review[];            // isSample true, createdBy = the loader
  readonly questions: readonly Question[];
  readonly participants: readonly Participant[];
  readonly assignments: readonly Assignment[];
  readonly answers: readonly Answer[];            // only of the Closed review
  readonly evidence: readonly Evidence[];         // only of the Closed review
}

export interface SampleDataRepository {
  /**
   * Writes the set in multi-row INSERT batches, one table after another, sequentially:
   * reviews first (so Remove always finds them), then children. Never one query per row.
   */
  insertSet(set: SampleDataSet): Promise<void>;
  countSampleReviews(): Promise<number>;
  /** Fixed statements over `is_sample = 1`; no per-row queries. Returns reviews removed. */
  removeAll(): Promise<number>;
  /** Compensation after a failed Add: same statements, limited to these review ids. */
  removeByIds(reviewIds: readonly string[]): Promise<void>;
}
```
Reloj: reutilizar el `Clock` que ya exista en `review/domain/ports.ts` (`now(): IsoDateTime`).
Se reutilizan sin cambios: `TeamDirectoryGateway` (`participant/domain/ports.ts`, `listTeams`, `listTeamMembers`), `CollaborationSignalsGateway`/`IdProvider`/`RandomSource` (`assignment/domain/ports.ts`), `EvidenceSource`/`FilterEvidenceByPeriod` (`evidence/domain/ports.ts`), `QUESTION_TEMPLATE` (`review/domain/entities.ts`, D-09).

### 3.2 Casos de uso (`src/sample/domain/services/`, uno por fichero)

| Fichero | Qué hace |
| --- | --- |
| `getSampleDataStatus.ts` | Lista equipos (`listTeams` + `listTeamMembers` de todos, recuento en memoria como `review/resolvers/listTeams.ts`), conserva los de ≥ 4 miembros (constante `SAMPLE_MIN_TEAM_SIZE = 4`) y cuenta samples. |
| `addSampleData.ts` | Orquesta: valida equipo, reúne miembros, `assignPeers`, evidencias, construye el juego, `insertSet`, encola resúmenes. Si algo falla tras empezar a escribir: `removeByIds` y error. |
| `removeSampleData.ts` | Llama a `removeAll` y devuelve el recuento. |
| `validateSampleTeam.ts` | `teamId` existe, miembros ≥ 4 (y ≤ `SAMPLE_MAX_PEOPLE`, [D]). |
| `buildSampleReviews.ts` | Las dos `Review` (ids, nombres [D], periodo, ventana [D], estados, `launchedAt`, `closedAt`, `createdBy`, `isSample: true`) y las preguntas de `QUESTION_TEMPLATE` con ids nuevos. |
| `cloneSampleAssignments.ts` | De la salida de **una sola** llamada a `assignPeers` genera las asignaciones de la review Closed (todas `SUBMITTED`) y de la Open (todas `NOT_STARTED`), con ids nuevos y mismas parejas, etiquetas y motivos. |
| `gatherSampleEvidence.ts` | Evidencias reales por persona evaluada (ver 3.4). |
| `pickSampleRating.ts` | Regla de notas (ver 3.5). |
| `composeSampleComment.ts` | Comentario de plantilla (ver 3.6). |
| `buildSampleAnswers.ts` | Respuestas y evidencias de la review Closed: por asignación `SUBMITTED` y pregunta, `pickSampleRating` + `composeSampleComment` + adjuntar evidencias. |
| `mapWithConcurrency.ts` | Límite de concurrencia (8) para llamadas HTTP al Teamwork Graph (el helper actual vive en `assignment/infrastructure`, y `domain` no importa infraestructura). |

### 3.3 Algoritmo de asignación real (reutilización)

[V] `assignPeers(input, { collaborators, ids, random })` (`assignment/domain/services/assignPeers.ts`): puntuación 3·incidencias + 1·comentarios + 2·páginas + 2·objetivos, límite de 3 por evaluador (`PEER_LIMIT`), respaldo `Same team` (`FALLBACK_REASON`), motivo legible `describeCollaboration`, etiquetas `Peer A/B/C` barajadas con `RandomSource` criptográfico y persistidas. `saveReviewWithPeople` ya lo llama así.
Plan:
1. `participants = listTeamMembers([teamId])` → `Participant { reviewId, accountId, teamId, managerAccountId: undefined }` (manager vacío, D-04/D-07).
2. Una sola llamada a `assignPeers` con `periodFrom = hoy−90 días`, `periodTo = hoy` y el gateway real `createTeamworkGraphCollaboratorsGateway()` [V `assignment/infrastructure/collaboratorsGateway.ts`, `asUser` = quien carga]. Las señales se calculan una vez: el snapshot compartido solo vive mientras la petición está en vuelo.
3. `reviewId` de ese cálculo = el de la review Closed; la Open se obtiene con `cloneSampleAssignments` (mismos pares, ids nuevos, `status NOT_STARTED`). Así no se pagan las señales dos veces ni hay dos repartos distintos.
4. Si el cálculo falla: `INTERNAL_ERROR`, nada escrito (como `saveReviewWithPeople`: «si falla cualquier consulta, el guardado devuelve error», D-10).
Sin cambios en `assignPeers`; los tests existentes siguen valiendo.

### 3.4 Evidencias (misma fuente que `suggest-evidence`, solo Jira)

[V] `suggestEvidence` llama a `searchEvidenceSources(query, { sources, filterByPeriod, onFailure, timeoutMs })` con `evidenceSources` (4 fuentes) y `jiraEvidenceSource.searchItems` (`atlassianUserAssigned/ReportedJiraWorkItems` + comentarios, `asUser`, `rovo/infrastructure/jiraEvidenceSource.ts`).
Plan: `gatherSampleEvidence` llama a `searchEvidenceSources` con `sources: [jiraEvidenceSource]` (inyectado), `filterByPeriod = filterEvidenceByPeriod`, `limit: 10`, `timeoutMs: 8000`, una persona evaluada cada vez, con `mapWithConcurrency(8)`. Devuelve `Map<accountId, readonly EvidenceCandidate[]>` en memoria; nada se envía al LLM ni al cliente.
- Un fallo de la fuente para una persona (`null`) se trata como «sin evidencias» (notas 2–4) y se registra con `logError` sin ids. [D]: degradar o abortar.
- Los campos guardados salen de `EvidenceCandidate`: `type 'JIRA'`, `externalId` (clave), `title`, `url` real; `suggested_by_rovo = false` (no intervino ningún LLM) [D].
- Solo incidencias de Jira: no se guardan títulos de páginas restringidas (D-07/D-10).
- Presupuesto de 25 s del resolver: ver riesgo R1.

### 3.5 Regla de notas (`pickSampleRating(hasEvidence, random)`)

- `hasEvidence` = la persona evaluada tiene ≥ 1 candidata; solo entonces el rango es 1–5; si no, 2–4.
- Toda respuesta con nota 1 o 5 adjunta ≥ 1 evidencia (regla de peers de `AGENTS.md` §7). Las demás adjuntan 0–2.
- Aleatoriedad: `RandomSource` criptográfico (el mismo puerto), nunca derivada de `reviewerId`, `revieweeId`, `collaborationScore` ni señales. Las notas no son una evaluación: son inventadas y se declaran así (la IA no puntúa; aquí tampoco hay IA).
- Pesos de la distribución: constantes en un único fichero, valores inventados [D].
- Las asignaciones SELF de la Closed también llevan respuestas (misma regla; la evidencia en Self es opcional).

### 3.6 Comentarios de plantilla (sin LLM)

`composeSampleComment(rating, competency, evidence | undefined, random)`: elige una plantilla por banda de nota y competencia, e interpola `{key} {title}` de la evidencia (p. ej. «Drove MC-64 Newsletter automation setup through to done»). Sin evidencia: plantilla genérica sin cita. Reglas: sin nombres propios ni referencias al evaluador (D-03); título truncado a una longitud fija; plantillas en un solo fichero de datos. **Los textos de las plantillas no están aprobados**: se pide la lista al usuario [D]; hasta entonces el implementador usa 2 placeholders por banda marcados `TODO(D-07)`.

### 3.7 Las dos reviews

| | Closed | Open |
| --- | --- | --- |
| `status` | `CLOSED` directamente (nunca pasa por Draft) | `OPEN` directamente |
| Periodo | `periodFrom = hoy−90`, `periodTo = hoy` (D-07) | igual |
| Ventana y fechas | [D] propuesta: `windowOpens = windowCloses = hoy`; `launchedAt = closedAt = now` (así `closesEarly` no sale) | [D] propuesta: `windowOpens = hoy`, `windowCloses = hoy+30` |
| Asignaciones | todas `SUBMITTED` (SELF + peers) | todas `NOT_STARTED`; quien carga ve sus tareas reales |
| Respuestas/evidencias | sí (`buildSampleAnswers`) | ninguna |
| Manager | vacío | vacío |
| Resumen | al insertar: `enqueueReviewSummaries(closedId)` (mismo caso de uso que usa el resolver `closeReview`), best effort; el trigger horario `closeReviewsTrigger` reintenta las cerradas en las últimas 24 h [V]. El consumer `summaryConsumer` genera con Forge LLM «by Rovo» como en una review real. Los temas se generan solos en la primera visita (D-16 revisada). | n/a |

`createdBy` = `accountId` de quien carga (viene del guard, no del payload).
Orden de escritura: `reviews` → `questions` → `participants` → `assignments` → `answers` → `evidence`, en lotes `INSERT ... VALUES (...),(...)` de ≤ 100 filas, secuenciales. Con N personas hay ≈ 8·N asignaciones por review y 5 preguntas: decenas de sentencias, no una por fila ni en paralelo.

## 4. Aislamiento: qué excluye o marca y dónde

Regla [P, de D-07]: sample visible (a) a HR admin en Reviews y en el Insights de esa review por id; (b) a quien lo cargó en My reviews, My results y Rovo `suggest-evidence` de sus tareas; (c) a nadie más. Fuera de Insights generales para todos.

Función nueva `src/review/domain/services/isReviewVisibleTo.ts`: `(review, accountId) => !review.isSample || review.createdBy === accountId`. Test propio.

| # | Sitio (fichero) | Hoy [V] | Cambio |
| --- | --- | --- | --- |
| 1 | `review/infrastructure/sqlReviewRepository.ts` `listReviews` | sin filtro | aplicar `samples`: `NONE` → `WHERE is_sample = 0`; `OWNED_BY` → `(is_sample = 0 OR created_by = ?)`; `ALL` → sin filtro. Combinar con `status`. |
| 2 | `review/domain/services/listReviews.ts` (lista HR) | todas | `samples: ALL` (HR ve todo, con etiqueta) |
| 3 | `insight/infrastructure/sqlInsightReviewRepository.ts` `listReviewsByStatus` y `listReviewsManagedBy` | `listReviews({status})` | pasar `samples`; `listReviewsManagedBy` → `NONE` (los samples no tienen manager) |
| 4 | `insight/domain/services/loadCrossPeriodContext.ts` (Insights entre periodos, `getCrossPeriodInsights`, `getCrossPeriodThemes`) | `listReviewsByStatus('CLOSED')` | `NONE` |
| 5 | `insight/domain/services/getMyResults.ts` | `listReviewsByStatus('CLOSED')` | `OWNED_BY actor` |
| 6 | `insight/domain/services/getMyResultDetail.ts` (`getReview`) | por id | `isReviewVisibleTo`; si no → `NOT_FOUND` (misma respuesta que un id inexistente) |
| 7 | `insight/domain/services/closeExpiredReviews.ts` | `listReviewsByStatus('OPEN')` | `ALL` [D: ¿se cierra el Open de ejemplo al pasar `windowCloses`?] |
| 8 | `insight/domain/services/listRecentlyClosedReviews.ts` | `listReviewsByStatus('CLOSED')` | `ALL` (el barrido de resúmenes debe cubrir el sample Closed) |
| 9 | `insight/domain/services/listTeamReviews.ts` | vía `listReviewsManagedBy` | sin cambio (ver 3) |
| 10 | Insights de una review por id (`loadInsightContext`) | `getReview` | sin cambio para HR; los no HR solo entran por alcance de manager y el sample no tiene manager |
| 11 | `answer/domain/services/buildMyAssignments.ts` (My reviews) | `getReview` por review | `if (!isReviewVisibleTo(review, actor)) continue` |
| 12 | `answer/domain/services/loadOpenAssignment.ts` (getAssessment, saveAnswer, submit, evidencias) | `getReview` | `NOT_FOUND` si no es visible |
| 13 | `answer/infrastructure/sqlPendingWorkRepository.ts` `COUNT_PENDING`, `LIST_UNDISMISSED_CLOSED`, `DISMISS` | join `reviews` | `AND (r.is_sample = 0 OR r.created_by = ?)`: el contador del menú y los avisos de review cerrada no cuentan samples ajenos |
| 14 | `identity/infrastructure/sqlParticipantRoleRepository.ts` `FIND_AS_PARTICIPANT` (hoy no une `reviews`) y `FIND_AS_MANAGER` | cualquier fila de `participants` da `PARTICIPANT` | unir `reviews` y excluir samples ajenos: sin esto, todo el equipo cargado ganaría `My reviews`/`My results` en el menú |
| 15 | `rovo/resolvers/listVisibleReviews.ts` (`get-person-summary`, `get-review-themes`) | Open y Closed | `NONE` (el agente los excluye; [D] confirmar «excluye» frente a «marca») |
| 16 | `rovo/domain/services/selectSuggestionTarget.ts` `listPending` | `getReview` y `status OPEN` | `isReviewVisibleTo`: solo quien cargó obtiene `suggest-evidence` del sample Open |
| 17 | Invitaciones y notificaciones | [V] no existe código de envío (D-01); `notifyPendingChanged` es solo frontend | nada que excluir |
| 18 | `review/infrastructure/reviewViewBuilder.ts` | `toBaseView` copia `Review` salvo `createdBy` | sin cambio: `isSample` viaja solo; sigue sin `createdBy` |
| 19 | Frontend: `features/reviews/components/ReviewsTable.tsx` (lista) y `features/reviewDetail/components/ReviewHeader.tsx` (detalle) | solo `StatusLozenge` | etiqueta `Sample` (texto de D-07) si `review.isSample`; ADS, tokens, sin estilo inline |

No hace falta cambio en `closeReview.ts` (HR puede cerrar el Open de ejemplo a mano).
`deleteReview` y `launchReview` solo operan sobre Draft; un sample nunca es Draft: sin cambios. `saveDraftReview`/`saveReviewWithPeople` no pueden editar un sample (no es Draft).
`cross_period_themes` no se rellena para samples (excluidos en #4).

Consultas por elemento: los lectores existentes que ya hacen una consulta por review (`getMyResults`, `listVisibleReviews`, `loadCrossPeriodContext`) crecen con cada juego de samples; filtrar en SQL (#1, #3) los excluye antes del bucle. Ver R2.

## 5. `Remove` y `Add` sin consultas por elemento

`Remove` (`removeAll`): 9 sentencias fijas en serie, hijos primero, el número no depende de cuántos samples haya (patrón de `DELETE_REVIEW_STATEMENTS` en `sqlReviewRepository.ts`, con subselect en vez de un id):

```sql
DELETE FROM evidence WHERE answer_id IN (SELECT id FROM answers WHERE assignment_id IN
  (SELECT id FROM assignments WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)))
DELETE FROM answers WHERE assignment_id IN
  (SELECT id FROM assignments WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1))
DELETE FROM assignments WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM participants WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM questions WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM person_summaries WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM review_themes WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM closed_review_notices WHERE review_id IN (SELECT id FROM reviews WHERE is_sample = 1)
DELETE FROM reviews WHERE is_sample = 1
```
`reviews` va al final: si falla a mitad, los samples siguen identificables y basta con reintentar (como el borrado de Draft, D-18). El recuento devuelto sale de un `SELECT COUNT(*)` previo sobre `is_sample = 1`, o de `affectedRows` de la última sentencia. `removeByIds` usa las mismas sentencias con `IN (?,?)` (un `?` por id, `bindParams(...ids)`), para la compensación de `Add`.

`Add`: siempre un juego nuevo (ids nuevos; no mira lo existente). Lecturas externas (no SQL): una lectura de miembros, una de señales (snapshot compartido), N de evidencias con concurrencia ≤ 8 y plazo por fuente. Escrituras: lotes multi-fila secuenciales (sección 3.7). Cero `Promise.all` sobre SQL. [V] `docs/ARCHITECTURE.md` «Consultas por invocación» pide número de consultas independiente del número de elementos o, si no se puede, en serie o por lotes pequeños; se cumple lo segundo. No se reutilizan `replaceAssignments`/`replaceParticipants` (insertan fila a fila).

## 6. Anonimato D-03

- Los tres resolvers devuelven solo recuentos, equipos y nombres de equipo. Ningún `accountId`, `assignmentId`, nombre de persona ni etiqueta. Pasar las respuestas por `assertNoPeerAuthorLeak` (`src/shared/anonymity.ts`) como hace el resolver `closeReview`.
- `logError` sin ids; los errores de evidencias vienen ya reconstruidos (`shared/infrastructure/teamworkGraph.ts`, D-03).
- Las etiquetas A/B/C salen de `assignPeers` (aleatorias y criptográficas, D-12); notas, plantillas y evidencias adjuntas se eligen con `RandomSource` y nunca dependen de `reviewerId`. Las evidencias son del evaluado, iguales para todos sus evaluadores posibles.
- `answers.updated_at` = el mismo instante para todas; nada ordena por evaluador.
- En Open/Closed la UI de la review ya solo muestra `x of N` (D-12). Nada nuevo expone nombres de evaluadores.
- Riesgo residual R3 (Open con una única respuesta real): ver sección 10.

## 7. Textos de `Review rules` (D-11)

Revisada la tabla de D-11 contra el diseño: ninguna afirmación pasa a ser falsa.
- «Draft → Open → Closed; nada editable tras lanzar»: los samples nacen Open/Closed sin pasar por Draft, pero nadie los ve en Draft; el texto describe el flujo del producto y sigue cierto. Confirmar con el usuario.
- «Cierre automático...»: el Open de ejemplo se cierra solo tras `windowCloses` [D].
- El resto (asignación, límite de 3, anonimato, umbrales 3/3, evidencia 1/5, Rovo) se cumple porque los samples usan el algoritmo real y las mismas reglas.
- Si las dudas sobre «el agente excluye/marca» o sobre pre-rellenar el Open cambian algo, repasar la fila «Rovo sugiere y resume».
Documentación a actualizar al cerrar: `docs/DECISIONS.md` (D-07 → implementado), `docs/DEMO.md` («no se inventan respuestas»), `docs/SEED_DATA.md`, `src/README.md`, `AGENTS.md` §4.1.

## 8. ¿Se pueden crear al instalar (`avi:forge:installed:app`)? Conclusión: NO; solo botón

Hechos [V]:
1. El manifest no tiene ningún `trigger` ni evento de ciclo de vida hoy.
2. Teamwork Graph y las evidencias se llaman todas con `api.asUser().requestTeamworkGraph(...)` (`shared/infrastructure/teamworkGraph.ts:41`, `assignment/infrastructure/goalSignals.ts:40`, `participant/infrastructure/teamworkGraphTeamDirectory.ts:82`); Jira con `asUser().requestJira` (`rovo/infrastructure/siteRequest.ts`).
3. `@forge/api` 8.5.1 (`node_modules/@forge/api/out/index.d.ts`, líneas 47–48 y 76–80): `requestTeamworkGraph` solo está en `AsUserFetchMethods`; `asApp()` no lo tiene. Ya constatado en `.claude/plans/contracts/block3.md` (P0) y descartado como opción (b) en `.claude/plans/contracts/spike-d10.md`.
4. Un evento de instalación corre sin invocación de usuario (es lo que dice D-07 respuesta 1 y `AGENTS.md` §5 para triggers). Sin usuario no hay `asUser()` implícito.

No verificado (no he podido consultar la documentación de Forge desde este entorno): el payload del evento incluye el `accountId` de quien instala (lo recuerdo como `installerAccountId`) y `asUser(userId?)` acepta un id explícito (firma en el `.d.ts`, línea 79), pero no consta que un evento de ciclo de vida admita esa suplantación ni qué consentimiento exige. Quien lo contraste debe mirar la doc de «lifecycle events» y de impersonación.

Aunque fuera técnicamente posible, choca con D-07: (a) el equipo lo elige quien carga y la instalación no tiene interfaz; (b) quien instala puede no ser administrador de Jira ni ver el mismo Teamwork Graph; (c) el tiempo de la función de evento es limitado y la carga ronda los 25 s (R1); (d) la app aún no ha pasado por el consentimiento ni las migraciones al instalar.
Decisión propuesta: solo el botón, como contempla D-07 respuesta 1. Alternativa si el usuario insiste: spike en `david-dev` con un trigger temporal sin commit.

## 9. Reparto para `domain-impl` y `ui-impl`, y tests

### 9.1 Orden

**Paso 0, secuencial, lo hace `domain-impl` antes de lanzar nada** (fija el contrato): `src/shared/infrastructure/sql/schema.ts`, `migration.ts`, `src/shared/types/domain.ts`, `src/shared/types/sampleData.ts`, `src/shared/types/index.ts`, `src/review/domain/ports.ts` (`SampleScope`, `ListReviewsQuery`), `src/insight/domain/ports.ts`, `src/sample/domain/ports.ts`. Con esto `ui-impl` ya puede empezar.

**Paso 1, en paralelo** (ningún fichero compartido):

| Tarea | Dueño | Ficheros |
| --- | --- | --- |
| B-sample-domain | `domain-impl` A | `src/sample/domain/services/*.ts` (3.2) y `__tests__` |
| B-sample-infra | `domain-impl` B | `src/sample/infrastructure/sqlSampleDataRepository.ts` (+ test con SQL mockeado) y `src/sample/infrastructure/dependencies.ts` (composition root: gateway de señales real, `jiraEvidenceSource`, `teamworkGraphTeamDirectory`, cola de resúmenes) |
| B-iso-review | `domain-impl` C | `review/infrastructure/sqlReviewRepository.ts`, `review/domain/services/{listReviews,isReviewVisibleTo}.ts`, tests de `review` |
| B-iso-answer | `domain-impl` D | `answer/domain/services/{buildMyAssignments,loadOpenAssignment}.ts`, `answer/infrastructure/sqlPendingWorkRepository.ts`, tests |
| B-iso-insight | `domain-impl` E | `insight/infrastructure/sqlInsightReviewRepository.ts`, `insight/domain/services/{loadCrossPeriodContext,getMyResults,getMyResultDetail,closeExpiredReviews,listRecentlyClosedReviews}.ts`, fixtures `insightFakes.ts`/`crossPeriodFakes.ts`, tests |
| B-iso-identity-rovo | `domain-impl` F | `identity/infrastructure/sqlParticipantRoleRepository.ts`, `rovo/resolvers/listVisibleReviews.ts`, `rovo/domain/services/selectSuggestionTarget.ts`, tests |
| F-settings | `ui-impl` | `static/frontend/src/ports/SampleDataApi.ts`, `adapters/forgeBridgeSampleDataApi.ts`, `features/settings/components/SampleDataSection.tsx` (+ subcomponentes), `features/settings/hooks/useSampleData.ts`, `pages/SettingsPage.tsx`, `app/dependencies.ts`, `app/SectionContent.tsx` |
| F-label | `ui-impl` (tras F-settings, mismo dueño) | `features/reviews/components/ReviewsTable.tsx`, `features/reviewDetail/components/ReviewHeader.tsx` (etiqueta `Sample`) |

**Paso 2, secuencial tras B-sample-domain y B-sample-infra:** `src/sample/resolvers/{getSampleDataStatus,addSampleData,removeSampleData}.ts` y `src/app/resolvers.ts`. Sin cambios en `manifest.yml` ni en scopes (no hay API nueva); `forge lint` debe pasar igual.

Notas para `ui-impl`: la página llama a un puerto, sin `invoke` en componentes; estilos `cssMap` en el mismo `.tsx`; componentes ADS vía MCP `ads`; `getSampleDataStatus` carga al abrir la sección (lectura pesada del grafo), sin bloquear el resto de `Settings`; el botón se deshabilita mientras `addSampleData` corre (evita dobles juegos por doble clic); el aviso aparece solo si `teams.length === 0`. Textos de UI: solo los de D-07 (`Sample data`, `Add sample data`, `Remove sample data`, `Sample`); los demás son [D].

### 9.2 Tests (`__tests__` junto a cada servicio; `AGENTS.md` §7)

Nuevos, `src/sample/domain/services/__tests__`:
- `pickSampleRating`: con evidencia sale 1–5 y sin ella nunca 1 ni 5; nunca depende de ids; con `RandomSource` falso recorre todo el rango.
- `buildSampleAnswers`: toda respuesta 1 o 5 de un peer lleva ≥ 1 evidencia; persona sin evidencias → todas 2–4 y sin evidencias; ninguna respuesta de la Open.
- `composeSampleComment`: cita `key + título` cuando hay evidencia; sin evidencia no cita; sin nombres; el servicio no tiene dependencia de LLM.
- `addSampleData`: llama a `assignPeers` una vez; límite de 3 por evaluador y motivo/respaldo conservados (fixtures de `assignPeers`); manager `undefined`; Closed `CLOSED` con asignaciones `SUBMITTED` y Open `OPEN` con `NOT_STARTED`; periodo = últimos 90 días con reloj falso; `createdBy` = actor; `isSample` true en ambas; encola resúmenes solo de la Closed; si `insertSet` falla llama a `removeByIds` y devuelve `INTERNAL_ERROR`; si las señales fallan no escribe nada; dos llamadas generan ids distintos (juego nuevo, sin leer lo existente); equipo con < 4 → `VALIDATION_ERROR`.
- `gatherSampleEvidence`: usa solo la fuente Jira y `filterByPeriod`; el fallo de una persona no tumba al resto; concurrencia ≤ 8.
- `getSampleDataStatus`: filtra equipos < 4; sin equipos → `teams: []`.
- `removeSampleData`: devuelve el recuento.
- Anonimato (obligatorio): `JSON.stringify` de las tres respuestas no contiene ningún `accountId` de la fixture ni `assignmentId` (`assertNoPeerAuthorLeak`).
- Infra `sqlSampleDataRepository`: nº de sentencias de `removeAll` fijo (9) con 1 o 100 samples; `insertSet` agrupa filas en lotes ≤ 100 y no lanza sentencias en paralelo; sin `IN ()` vacío en `removeByIds`.
- Resolvers: `FORBIDDEN` para HR admin sin `isJiraAdmin` y para participante; `VALIDATION_ERROR` con payload inválido; nunca lanzan.
Aislamiento (uno por fila de la sección 4): `isReviewVisibleTo`; `sqlReviewRepository` con `NONE`/`ALL`/`OWNED_BY` (SQL generado); `loadCrossPeriodContext` y `getMyResults` no ven samples ajenos; `buildMyAssignments`/`loadOpenAssignment` ocultan sample ajeno y muestran el propio; `sqlPendingWorkRepository` (3 consultas con el predicado); `sqlParticipantRoleRepository` (sin rol por participar solo en samples ajenos); Rovo `listVisibleReviews` sin samples y `selectSuggestionTarget` solo con el propio.
Frontend (si hay marco de tests): etiqueta `Sample`; aviso sin equipos; botón deshabilitado durante la carga. Además verificar a ojo en el navegador (CLAUDE.md).

## 10. Riesgos y dudas

### Riesgos
- **R1, presupuesto de 25 s del resolver** [V `AGENTS.md` §5]: señales del grafo (hasta 30 usuarios, 2 páginas por consulta) + evidencias por persona (hasta 8 s cada una, concurrencia 8) + escritura. Un consumer no sirve porque no tiene `asUser`. Mitigaciones: ejecutar señales y evidencias a la vez, tope `SAMPLE_MAX_PEOPLE`, plazos por fuente. Medir en `david-dev` con un equipo real antes de fijar el tope.
- **R2, más samples = más consultas en lectores existentes** (patrón por review en `getMyResults`, `listVisibleReviews`, `loadCrossPeriodContext`, ya anotado en `docs/ARCHITECTURE.md`). El filtro en SQL (#1, #3) los saca antes del bucle; las rutas HR que usan `ALL` ven todos los samples. `Add` sin tope los acumula.
- **R3, anonimato en el Open de ejemplo (D-03)**: solo quien carga responde de verdad; el `x of 3` de esa review (que HR ve en Open) cambia únicamente cuando responde esa persona, y cualquiera que sepa quién cargó los datos puede atribuirle la respuesta a un compañero. Es la misma clase de inferencia por recuento ya aceptada en D-12, pero aquí es trivial. Opciones, sin decidir: aceptar (dato de ejemplo y quien responde es quien carga), ocultar el progreso en reviews de ejemplo, o pre-enviar respuestas sintéticas de los demás en el Open.
- **R4, títulos de incidencias**: se leen con los permisos de quien carga y se guardan; un HR admin sin acceso a ese proyecto vería el título. D-07 acepta solo Jira por esto; el riesgo es menor pero existe.
- **R5, orfandad**: un resumen en vuelo que termine después de `Remove` puede escribir en `person_summaries` una fila sin review (`saveSummary` no comprueba que exista). Inocuo; solo ocupa filas.
- **R6, ventana de escritura**: mientras `Add` escribe, un HR que refresque la lista puede ver una review de ejemplo a medias. Mitigado por `reviews` primero + compensación; no se resuelve del todo.

### Dudas para contrastar en Confluence o con el usuario
1. **Manager vacío «y HR puede elegirlo luego como en una review normal»**: [V] el manager solo se elige en Draft (D-04) y los samples nunca son Draft. ¿Se acepta que no se pueda elegir, o los samples nacen en Draft?
2. **Textos**: nombres de las dos reviews; aviso sin equipo de 4+; etiqueta y ayuda del selector de equipo; mensajes de éxito y error de Add/Remove; ¿modal de confirmación en `Remove`?; ¿se muestra el resultado de Add (recuentos)? Solo `Sample data`, `Add sample data`, `Remove sample data` y `Sample` están en D-07.
3. **Plantillas de comentario**: la lista de frases por banda de nota y competencia (los datos visibles de la demo).
4. **Ventana de las reviews** (`windowOpens/windowCloses`): D-07 solo fija el periodo. ¿Se cierra sola la Open de ejemplo al pasar `windowCloses` (D-02)? ¿Qué plazo?
5. **Quien carga, ¿tiene que pertenecer al equipo elegido?** Si no pertenece no tiene tareas en la Open. ¿Se le añade como participante o se avisa?
6. **Tamaño**: ¿tope de personas (`SAMPLE_MAX_PEOPLE`) y de juegos acumulados? Equipos de más de 30 pierden señales (límite del gateway).
7. **Rovo**: ¿«excluye» o «marca» (D-07 dice «excluye o marca»)? El plan propone excluir de resúmenes y temas y permitir `suggest-evidence` de las tareas propias.
8. **Open de ejemplo con respuestas de otros** (R3): aceptar, ocultar progreso o pre-enviar.
9. **Etiqueta `Sample`**: ¿también en My reviews, My results, la página de Insights de una review y Rovo? D-07 dice lista y detalle.
10. **Fallo de evidencias** de una persona: ¿se degrada a notas 2–4 (propuesto) o se aborta?
11. **`suggested_by_rovo` de las evidencias de ejemplo**: propuesto `false`.
12. **Pesos de la distribución de notas** y número de evidencias por respuesta (0–2): inventados, sin respaldo.
13. **Un HR admin con grupo guardado que no incluya a quien carga** no ve los samples en `Reviews`; ¿basta o debe poder verlos el administrador?
14. **Nueva entidad `src/sample/`**: confirmar que no se prefiere colgar el caso de uso de `review/`.
15. **Evento de instalación**: la conclusión (no, solo botón) se apoya en tipos locales y en spikes anteriores; el comportamiento del evento de ciclo de vida con `asUser(id)` no está contrastado con la documentación de Forge.

## 11. Respuestas del usuario (2026-12-08) y cambios al plan

Registradas en `docs/DECISIONS.md` (D-07, puntos 5–12, y nota de D-06 del 2026-12-08). Mandan sobre lo anterior de este plan:

- **Manager:** vacío y sin edición (duda 1).
- **Equipo:** cualquier equipo real de 4 o más. Si quien carga no es miembro, se le añade como participante solo en esas dos reviews (participante con `team_id` del equipo elegido). No se crea ningún equipo ni grupo (duda 5). `getSampleDataStatus` lista todos los equipos de 4+, no solo los de quien carga.
- **Ventana de la Open:** `windowOpens` = día de carga, `windowCloses` = +30 días; se cierra sola (duda 4). Closed: ventana dentro del periodo, ya cerrada.
- **Rovo:** sí al resumen por persona y a los temas de la Closed de ejemplo; el agente Rovo excluye las reviews de ejemplo; `suggest-evidence` funciona en las tareas propias (duda 7).
- **R3 / duda 8:** se acepta; sin cambios.
- **Etiqueta `Sample`** (duda 9): lista, detalle, card de My reviews, fila de My results y página de respuestas de una persona. Ampliar la fila 19 de la tabla de aislamiento.
- **Acceso** (duda 13): sin regla nueva. **Cambio de contrato en `identity` (D-06):** selector HR admin múltiple con la opción fija «Jira administrators» (permiso `ADMINISTER`) marcada por defecto, más grupos de Jira. `isHrAdmin` = cumple cualquiera de las opciones marcadas. Config: sustituir `hr-group` (string) por una lista; migrar el valor guardado (grupo único → `[grupo]`, sin la opción fija; sin valor → solo la opción fija). `AppSettings.hrGroup` → `hrGroups: string[]` + `includeJiraAdmins: boolean` (o equivalente). Revisar `guardHrAdmin`, `guardInsightViewer`, `resolveActionViewer`, `saveHrGroup`, `getSettings` y la pantalla `Settings`. Va en la ola 1, en paralelo con la migración de samples (ficheros distintos).
- **Decididas sin cambio funcional:** `suggested_by_rovo = false` (duda 11); fallo de evidencias → notas 2–4 (duda 10); `src/sample/` (duda 14); tope de personas tras medir en `david-dev` (duda 6). Pesos de notas (duda 12): sin evidencia 2 → 20 %, 3 → 45 %, 4 → 35 %; con evidencia 1 → 5 %, 2 → 15 %, 3 → 35 %, 4 → 30 %, 5 → 15 %.
- **Instalación:** solo botón (punto 8).

## 12. Borrador de textos y plantillas (PENDIENTE DE REVISIÓN DEL USUARIO)

Textos de UI (inglés). Los marcados con ✔ ya están aprobados en D-07.

| Sitio | Texto |
| --- | --- |
| Título de la sección ✔ | `Sample data` |
| Descripción de la sección | `Load two example reviews built from a real team and its Jira work in the last 90 days, so you can explore Insights, answers and summaries. Ratings and comments are made up and marked as Sample. Nothing is sent to anyone.` |
| Selector de equipo, etiqueta | `Team` |
| Selector de equipo, ayuda | `Teams with 4 or more people. If you are not in the team, you are added to the sample reviews so you can try the review form.` |
| Botón ✔ | `Add sample data` |
| Aviso sin equipo de 4+ | `Sample data needs a team with at least 4 people. Create one in Teams and come back.` |
| Éxito al añadir | `Sample data added: 2 reviews with {n} people. Find them in Reviews and My reviews.` |
| Aviso si quien carga no es HR admin | `Only HR admins see sample reviews in Reviews and Insights. You can still answer yours in My reviews.` |
| Error al añadir | `Sample data couldn't be added. Nothing was saved. Try again.` |
| Botón ✔ | `Remove sample data` |
| Modal de `Remove`, título | `Remove all sample data?` |
| Modal de `Remove`, cuerpo | `This deletes every sample review, with its answers and summaries. Real reviews are not affected.` |
| Modal de `Remove`, botones | `Remove` · `Cancel` |
| Éxito al borrar | `Sample data removed.` |
| Error al borrar | `Sample data couldn't be removed. Try again.` |
| Etiqueta ✔ | `Sample` |
| Review Closed, nombre | `Sample – {Team} – Last quarter` |
| Review Open, nombre | `Sample – {Team} – In progress` |
| Opción fija del selector HR (D-06) | `Jira administrators` |
| Etiqueta del selector HR (D-06) | `HR admin groups` (hoy `HR admin group`) |

Plantillas de comentario (sin LLM). `{issue}` = `KEY título` truncado; `{competency}` en minúsculas. Notas 1 y 5 siempre llevan evidencia.

| Nota | Con evidencia | Sin evidencia |
| --- | --- | --- |
| 5 | `Drove {issue} through to done and raised the bar for the team on {competency}.` · `{issue} is a clear example of outstanding {competency}.` | — |
| 4 | `Solid {competency} on {issue}; delivered without needing reminders.` · `Handled {issue} well and kept others in the loop.` | `Consistently strong {competency} this period.` |
| 3 | `Did what was expected on {issue}.` · `{issue} was delivered as planned; steady {competency}.` | `Meets expectations on {competency}.` |
| 2 | `{issue} took longer than expected; more {competency} would help.` · `Needed support to move {issue} forward.` | `Room to grow on {competency}; worth agreeing concrete goals.` |
| 1 | `{issue} stalled for long periods; {competency} needs clear improvement.` | — |

## 13. Cuatro reviews Closed de ejemplo (D-07 punto 14)

Autor: `architect`, 2026-12-08. Base: `docs/DECISIONS.md`, D-07 punto 14. **Sustituye** a: sección 0 («dos reviews»), 3.3 (una sola review Closed), 3.7 (tabla de dos reviews), fila 4 de la sección 4 («`loadCrossPeriodContext` → `NONE`») y el texto «2 por juego» de `SampleDataStatusResponse`. Todo lo demás del plan sigue vigente. Leyenda como en la cabecera: [V] verificado en código, [P] propuesta, [D] duda. No hay código de producto escrito.

### 13.0 Resumen

- `Add` crea 5 reviews: 4 Closed (índice de periodo `k` = 0..3, 0 = la más reciente) y la Open de hoy, sin cambios.
- Una sola lectura de señales (`assignPeers`, últimos 90 días, como hoy) y **una sola lectura de evidencias por persona sobre los ~363 días enteros**, repartida en memoria por periodo (mismo coste de lectura que hoy; ver 13.5).
- Las Closed entran en Insights generales (`loadCrossPeriodContext` pasa a `ALL`); siguen fuera: managed reviews, agente Rovo, My results/My reviews de otros, avisos de review cerrada (13.4).
- Notas: distribución por periodo con tendencia creciente (13.3). La IA no puntúa; sin IA en notas ni comentarios.
- Cabe en el resolver (25 s) con un tope de personas; no se mueve a la cola (13.5).

### 13.1 Nombres de las 4 Closed (borrador, pendiente de aprobación del usuario)

| `k` | Periodo (hoy = día de carga) | Nombre |
| --- | --- | --- |
| 0 | `hoy−90 … hoy` | `Sample – {Team} – Last quarter` (igual que hoy) |
| 1 | `hoy−181 … hoy−91` | `Sample – {Team} – 2 quarters ago` |
| 2 | `hoy−272 … hoy−182` | `Sample – {Team} – 3 quarters ago` |
| 3 | `hoy−363 … hoy−273` | `Sample – {Team} – 4 quarters ago` |
| Open | `hoy−90 … hoy` (igual que hoy) | `Sample – {Team} – In progress` (igual que hoy) |

Por qué «quarters ago» y no `Q1 2026`: los periodos son ventanas móviles de 90 días desde el día de carga, no trimestres de calendario; una etiqueta `Q3` sería falsa. Dos juegos cargados el mismo día repiten nombre: `reviewHeaders` (`static/frontend/src/features/crossPeriod/utils/format.ts`) [V] ya añade el periodo y un ordinal cuando hay nombres repetidos.

### 13.2 Fechas: periodo, ventana, `closedAt` y orden en Insights generales

Cómo elige y ordena Insights generales [V `selectCrossPeriodReviews.ts:14-30`, `loadCrossPeriodContext.ts:90-129`]:
- Solo `status = CLOSED`, con ≥ 1 asignación `SUBMITTED` (`listReviewIdsWithSubmissions`) y ≥ 1 persona en el alcance del visor; mínimo 2 reviews (`MIN_REVIEWS`).
- Orden ascendente por `periodTo`, luego `periodFrom`, luego `closedAt`, luego `id`. **`closedAt` solo desempata**; manda `periodTo`.
- `Last 3 reviews` = las 3 últimas de esa lista; `Last 2 years` = `dayOf(periodTo) >= hoy − 2 años`. Las 4 de ejemplo caen dentro (la más antigua termina en `hoy−273`).
- Las cifras de cada review exigen ≥ 3 personas y 3 de 3 pares (D-03); las de ejemplo cumplen si el equipo da 3 pares a ≥ 3 personas.

Propuesta [P] (constantes en `sampleConstants.ts`):

```ts
export const SAMPLE_CLOSED_REVIEWS = 4;
export const SAMPLE_PERIOD_DAYS = 90;          // periodFrom = periodTo - 90 d (como hoy)
export const SAMPLE_PERIOD_STRIDE_DAYS = 91;   // periodTo(k) = hoy - 91 * k; sin día compartido
```
- `periodTo(k) = hoy − 91·k`, `periodFrom(k) = periodTo(k) − 90`. Contiguos y sin solape (el periodo `k+1` acaba el día anterior al inicio del `k`). Abarcan ~363 días. [D menor] el usuario dijo «90–180, 180–270…»: con paso 90 el día frontera se repetiría en dos periodos y sus evidencias podrían salir en ambos; con 91 no. Confirmar.
- Ventana de cada Closed, como hoy pero relativa a su `periodTo(k)`: `windowOpens = periodTo(k) − 14`, `windowCloses = periodTo(k) − 7`, `launchedAt = windowOpens`. Dentro del periodo y ya cerrada.
- `closedAt = now` **para las cuatro** [P]. Razones: (1) no cambia el orden (manda `periodTo`); (2) el barrido horario `listRecentlyClosedReviews` solo reintenta resúmenes de reviews cerradas en las últimas 24 h [V `listRecentlyClosedReviews.ts:4-16`], así que un `closedAt` retrasado dejaría sin reintento a las 3 antiguas; (3) ninguna pantalla muestra `closedAt` [V grep: solo `ORDER BY` de avisos, que ya excluyen samples]. Alternativa: `closedAt = windowCloses(k)` (más realista, sin reintento del barrido). [D menor]
- Open: sin cambios (periodo `hoy−90…hoy`, ventana `hoy…hoy+30`). Comparte periodo con la Closed `k=0` y no cuenta como periodo (no es Closed). Ver duda 3 sobre su cierre automático.
- `answers.updated_at` de cada Closed = `windowCloses(k)` a las 12:00 UTC, igual para todas las respuestas de esa review (nada ordena por evaluador, D-03).

### 13.3 Variación de notas entre periodos (plantilla, sin IA)

Regla que no cambia [V `pickSampleRating.ts`, `buildSampleAnswers.ts`]: con evidencia disponible el rango es 1–5, sin ella 2–4; toda nota 1 o 5 adjunta ≥ 1 evidencia (peers y self en el ejemplo); las demás 0–2. Las notas salen solo del `RandomSource` (no de ids, señales ni puntuación de colaboración). «Determinista» aquí = la **distribución** es una constante por periodo; los sorteos son criptográficos como hoy (los tests usan `cyclingRandom`).

Modelo [P]: un perfil por periodo, índice `k` (0 = más reciente). Todos los números son inventados y se declaran así; el usuario puede retocarlos. Pesos en %, suman 100.

| `k` | Pares con evidencia (1,2,3,4,5) → media | Pares sin evidencia (2,3,4) → media | `selfLiftPercent` | `evidenceAttachPercent` |
| --- | --- | --- | --- | --- |
| 0 | 2, 8, 25, 40, 25 → 3.78 | 10, 40, 50 → 3.40 | 10 | 70 |
| 1 | 3, 14, 34, 36, 13 → 3.42 | 15, 45, 40 → 3.25 | 25 | 55 |
| 2 | 4, 17, 37, 31, 11 → 3.28 | 20, 45, 35 → 3.15 | 40 | 40 |
| 3 | 5, 20, 40, 25, 10 → 3.15 | 25, 50, 25 → 3.00 | 55 | 30 |

- **Media de pares** sube de ~3.1 a ~3.6 en el año (peer average KPI y líneas por competencia).
- **Salto mayor entre `k=0` y `k=1`** a propósito: los temas de Insights generales comparan solo las dos últimas reviews (`getCrossPeriodThemes.ts:15`, `REVIEWS_COMPARED = 2`); el comentario depende de la banda de nota, así que cambiar la mezcla de bandas entre esas dos hace que el LLM vea temas que suben o bajan. Con un salto pequeño saldrían todos `stable`.
- **Gap Self–Peers**: la nota Self se saca como la de pares y, con probabilidad `selfLiftPercent`, sube 1 punto (tope 4 sin evidencia; 5 solo con evidencia). Gap esperado ≈ +0.10 (reciente) … +0.55 (antiguo): la brecha se cierra con el tiempo. Cálculo en backend (`aggregateAcrossReviews.gapOf`), sin cambios.
- **% con evidencia**: `evidenceAttachPercent` es la probabilidad de adjuntar 1..2 evidencias a una respuesta NO extrema cuando la persona tiene evidencia; las 1 y 5 siempre ≥ 1. Sube de ~30 % a ~70 %. Sustituye al `random.nextInt(room + 1)` actual.
- **Por competencia** (Execution, Delivery, Collaboration, Communication, Ownership; `QUESTION_TEMPLATE` D-09): perfil efectivo = `clamp(k + SAMPLE_COMPETENCY_PERIOD_OFFSET[order − 1], 0, 3)` con `[0, 0, +1, −1, 0]`: Collaboration mejora más tarde y Communication ya parte alto; así las líneas no salen paralelas.
- **Completitud**: 100 % en las cuatro (todo `SUBMITTED`). No se simula falta de respuestas (cambiaría la elegibilidad 3 de 3).
- **Cola de realidad**: la evidencia es real. Si el site no tiene incidencias de esa persona en un periodo antiguo, ese periodo sale con notas 2–4, sin evidencia y 0 % de evidencia (sin inventar nada; ver duda 1).

Tipos y firmas:

```ts
// src/sample/domain/sampleConstants.ts
export interface SamplePeriodProfile {
  readonly peerWithEvidence: readonly RatingWeight[];
  readonly peerWithoutEvidence: readonly RatingWeight[];
  readonly selfLiftPercent: number;
  readonly evidenceAttachPercent: number;
}
export const SAMPLE_PERIOD_PROFILES: readonly SamplePeriodProfile[]; // length 4, index = k
export const SAMPLE_COMPETENCY_PERIOD_OFFSET: readonly number[];     // length 5
// Sustituye a RATING_WEIGHTS_WITH(OUT)_EVIDENCE (se borran).

// pickSampleRating.ts
export const pickSampleRating: (
  hasEvidence: boolean,
  random: RandomSource,
  options: { readonly periodIndex: number; readonly competencyOrder: number; readonly isSelf: boolean },
) => Rating;

// buildSampleAnswers.ts: añade periodIndex y updatedAt por review
export const buildSampleAnswers: (
  assignments: readonly Assignment[],
  questions: readonly Question[],
  evidenceByReviewee: ReadonlyMap<string, readonly EvidenceCandidate[]>,
  dependencies: {
    readonly ids: IdProvider;
    readonly random: RandomSource;
    readonly updatedAt: IsoDateTime;
    readonly periodIndex: number;
  },
) => SampleAnswers; // se llama 4 veces, una por Closed
```

### 13.4 Dónde se excluían samples y qué cambia

**Cambia (Insights generales):**

| # | Sitio | Hoy [V] | Cambio |
| --- | --- | --- | --- |
| 1 | `src/insight/domain/services/loadCrossPeriodContext.ts:90` (usado por `getCrossPeriodInsights` y `getCrossPeriodThemes`) | `listReviewsByStatus('CLOSED', { kind: 'NONE' })` | `{ kind: 'ALL' }`. Defensa añadida: tras el filtro `status === 'CLOSED'`, descartar `review.isSample === true` si `!input.viewer.isHrAdmin`. Hoy un manager ya los pierde en `scopeReviews` (los samples no tienen manager, `resolveInsightScope.ts:11-14`), pero la regla explícita evita depender de eso. |
| 2 | `src/insight/domain/services/aggregateAcrossReviews.ts:214-219` (`reviews`) | `{ reviewId, reviewName, periodFrom, periodTo }` | añadir `...(review.isSample ? { isSample: true } : {})` |
| 3 | `src/shared/types/crossPeriod.ts:26-31` `CrossPeriodReviewView` | sin marca | `readonly isSample?: boolean;` (marca de la review, no identifica a nadie; D-03 intacto) |
| 4 | `static/frontend/src/features/crossPeriod/components/EvidenceTrend.tsx:~67` (tabla `Ratings with evidence by review`) | solo `reviewName` | `{review.isSample && <SampleLabel />}` junto al nombre. Las etiquetas de ejes y leyendas de gráficos son texto plano: ahí vale el prefijo `Sample –` del nombre [D 6]. |
| 5 | `src/insight/domain/services/__tests__/crossPeriodInsights.test.ts:244-247` | exige `NONE` | cambiar a `ALL` (ver 13.7) |
| 6 | `docs/ARCHITECTURE.md` (nota «Pendiente de revisar» de `loadCrossPeriodContext`) y DECISIONS D-07 («Propuesta de diseño»: «fuera de Insights generales», «Dos reviews», líneas 229 y 231) | texto antiguo | anotar «sustituido por el punto 14» |

**Cambia por rendimiento (consultas por elemento, obligatorio en este slice):** `loadCrossPeriodContext.ts` hace `Promise.all` por review en `scopeReviews` (línea 49, `listParticipants`) y en `slices` (línea 131, `listQuestions` + `loadReviewData` con ~3 consultas cada uno). Cada `Add` suma 4 Closed visibles para HR y `Add` siempre añade juegos nuevos, así que el pico crece sin tope: con 3 juegos y un par de reviews reales son ~14 reviews × (1 + 4) consultas simultáneas, justo el patrón que dio `CONNECTION_QUEUE_LIMIT_REACHED` (`docs/ARCHITECTURE.md` «Consultas por invocación», que ya lista este fichero como pendiente). Cambio [P]: ejecutar ambos bucles **en serie o en lotes de 3** (helper `mapInChunks(items, size, fn)` en `src/insight/domain/services/`, sin cambiar puertos). Las llamadas globales ya van con `IN`: `listReviewIdsWithSubmissions`. Mismo cambio para `getMyResults.ts:48-53` (`Promise.all` por review + `isMyClosedReview` + `loadReviewData`: quien carga ve ahora 4 filas más por juego). Un puerto con `IN (...)`/`GROUP BY` (`listParticipantsByReview(ids)`) sería mejor pero toca puertos y adapters de insight; [D 7].

**Se mantienen excluidas / filtradas (sin cambio):**

| Sitio | Qué hace |
| --- | --- |
| `src/insight/infrastructure/sqlInsightReviewRepository.ts:31` `listReviewsManagedBy` → `NONE` | Managed reviews / `Reviews with your team`: los samples no tienen manager (D-07 punto 5). |
| `src/rovo/resolvers/listVisibleReviews.ts:20-21` → `NONE` | El agente Rovo excluye las de ejemplo (D-07 punto 7). |
| `src/insight/domain/services/getMyResults.ts:44-47` → `OWNED_BY` | My results de otros: solo ve las suyas quien cargó (punto 10). |
| `src/insight/domain/services/getMyResultDetail.ts:31` y `isReviewVisibleTo.ts` | Detalle por id oculto a terceros (`NOT_FOUND`). |
| `src/answer/domain/services/buildMyAssignments.ts:89`, `loadOpenAssignment.ts:30`, `src/rovo/domain/services/selectSuggestionTarget.ts:53` | My reviews, formulario y `suggest-evidence`: solo el cargador. |
| `src/answer/infrastructure/sqlPendingWorkRepository.ts:17,20,30` | Contador y avisos de review cerrada: sin samples ajenos. Las Closed son todo `SUBMITTED`, así que nadie recibe aviso. |
| `src/identity/infrastructure/sqlParticipantRoleRepository.ts:9,14` | Un miembro del equipo no gana `My reviews`/`My results` por un sample ajeno. |
| `closeExpiredReviews.ts:15`, `listRecentlyClosedReviews.ts:13`, `listReviews.ts:29` → `ALL` | Cierre automático, barrido de resúmenes y lista HR cubren samples. |

Insights por review (`loadInsightContext`, `getInsights`, `getPersonAnswers`): sin cambio; HR abre cualquier sample por id.

**D-03 (no se cambia, y se refuerza):** las 5 reviews usan las mismas parejas (una sola lectura de señales). Si se copiasen también las etiquetas, `Peer A` sería la misma cuenta en las 4 Closed y HR podría cruzarlas. Por eso `cloneSampleAssignments` **reparte etiquetas A/B/C de nuevo, al azar, por review y por evaluado** (`shuffleItems` con `RandomSource`, como `assignPeers` líneas ~119-130). Test obligatorio (13.7). Ningún DTO nuevo lleva `accountId`; `CrossPeriodReviewView.isSample` es un booleano de la review.

### 13.5 Coste y tiempo

Hoy (medido): Add ≈ 8 s con 4 personas, 5.5 s con 8 personas; límite del resolver 25 s [V `AGENTS.md` §5]. Lo siguiente es **estimación, no medición**.

| Pieza | Hoy | Nuevo | Δ |
| --- | --- | --- | --- |
| Señales TWG (`assignPeers`) | 1 lectura, en paralelo con evidencias | igual (periodo `k=0`) | 0 |
| Evidencias Jira | 1 llamada por persona (2 consultas TWG paginadas + 1 de trabajo + hasta 30 incidencias × comentarios, concurrencia 8, 8 s por persona) | **1 llamada por persona con `periodFrom = periodFrom(3)` y `periodTo = hoy`**, `limit` 100; después `filterEvidenceByPeriod` por periodo y tope 10 por persona y periodo, en memoria | ≈ 0 en nº de llamadas; ventana de comentarios `since` más larga (P364D): +0.5–1.5 s, acotado por los 6,5 s de comentarios y 8 s por persona |
| Escrituras SQL (lotes de 100, en serie) | ~9 sentencias | N=4: ~16; N=8: ~20–28; N=12: ~30–40 | +0.8 s (N=4), +1.5–3 s (N=8) |
| Encolar resúmenes | 1 review × ~6 consultas + 1 `push` | 4 reviews, **en serie**, ~6 consultas + 1 `push` cada una | +1–1.5 s |
| Total estimado | 8 s (N=4), 5.5 s (N=8) | **≈ 10–11 s (N=4), 8–11 s (N=8), 12–15 s (N=12), 18–22 s (N=20)** | |

Nº de filas con N personas (+ el cargador si no es miembro): asignaciones ≈ 4N por review (1 Self + hasta 3 pares) × 5 reviews; respuestas = asignaciones de las 4 Closed × 5 preguntas = 80N (≤ 4×20N); evidencias ≤ 2 por respuesta (en la práctica ~0.7–1 por respuesta). N=8: ~640 respuestas ≈ 7 lotes, ≤ 1280 evidencias ≈ ≤ 13 lotes.

Decisión [P]:
1. **Se queda en el resolver.** Un consumer no tiene `asUser()` (R1 de la sección 10: sin él no hay `requestTeamworkGraph`), y llevar el juego ya construido (≈ 1000–2500 filas) por eventos de cola supera el tamaño razonable de un evento y complica la compensación. Lo que sí es asíncrono ya lo es: los resúmenes (consumer `fairview-summary-consumer`, `summaryConsumer.ts`, `timeoutSeconds: 120`, concurrencia 2).
2. **Tope de personas `SAMPLE_MAX_PEOPLE`** (abierto en D-07: «tras medir en `david-dev`»). Con estas estimaciones propongo `12` provisional y medir con 4, 8, 12 y 20 personas antes de fijarlo. Regla de decisión: si N=12 supera 18 s medidos, bajar el tope; **no** dividir `Add` en dos llamadas ni mover escrituras a la cola.
3. **Presupuesto para el encolado.** `addSampleData` mide el tiempo transcurrido con el `Clock` inyectado; si pasan 20 s antes de encolar los resúmenes de una review, deja de encolar y devuelve igualmente `ok` (las que falten las recoge el barrido horario, posible porque `closedAt = now`, 13.2). Constante `SAMPLE_ENQUEUE_DEADLINE_MS = 20_000`. Encolado siempre en serie, cada review en su `try/catch` (como hoy).
4. Sin `Promise.all` por elemento sobre SQL; las lecturas a Jira/TWG siguen con `mapWithConcurrency(8)`. Las escrituras siguen siendo lotes de 100 en serie, tabla a tabla, `reviews` primero (5 filas, 1 lote) para que `removeByIds` siempre encuentre los 5 ids.
5. Resúmenes Rovo: ×4 trabajos (N personas elegibles por review). Con N=8 son ~32 trabajos del LLM, a concurrencia 2: del orden de minutos en segundo plano; la UI ya trata el resumen como «generándose». Los temas por review se generan en la primera visita (D-16 revisada) y los de Insights generales (2 últimas) en la primera visita a esa pantalla, con una llamada al LLM en ese resolver y caché por reviews y personas; sin cambios.
6. `Remove`: sigue con las 9 sentencias fijas [V `sqlSampleDataRepository.ts:22-36`]. La tabla `cross_period_themes` no se limpia: su clave es un hash de `reviewId`+personas, sin `review_id`; las filas de un juego borrado quedan huérfanas y nunca se leen (solo JSON de títulos, sin datos personales). Vaciarla entera destruiría la caché de las reviews reales. [D 4]

Riesgo de lectura (consultas simultáneas): ver 13.4, cambio de rendimiento.

### 13.6 Textos que cambian

**`Review rules` (D-11), revisada fila a fila:** ninguna afirmación pasa a ser falsa; no hay que cambiar `reviewRulesTopics.ts` ni pedir aprobación.
- Asignación, límite de 3, `Peer A/B/C`, umbral 3/3, 3 personas por equipo/proyecto, evidencia 1/5, Rovo, estados, cierre y manager: se cumplen igual; las Closed de ejemplo usan el algoritmo real y las mismas reglas.
- «Peer A, B y C, never with a name»: sigue cierto; las etiquetas se reparten de nuevo por review (13.4).
- «Team and project figures need at least 3 people»: sigue cierto en Insights generales (las cifras de cada review exigen 3).
- «Reviews go from Draft to Open to Closed»: igual que con una sola Closed de ejemplo (nacen sin pasar por Draft; ya anotado en la sección 7).
- Texto de D-11 que sí hay que anotar en DECISIONS al implementar: «revisado el 2026-12-08, sin cambios por D-07 punto 14».

**Sección `Sample data`** (`static/frontend/src/features/settings/components/SampleDataSection.tsx:32-36`, `useSampleData.ts:59`), borrador para aprobar:

| Sitio | Hoy | Borrador |
| --- | --- | --- |
| Descripción | `Load two example reviews built from a real team and its Jira work in the last 90 days, so you can explore Insights, answers and summaries. Ratings and comments are made up and marked as Sample. Nothing is sent to anyone.` | `Load five example reviews built from a real team and its Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone.` |
| Éxito al añadir | `Sample data added: {n} reviews with {m} people. Find them in Reviews and My reviews.` | sin cambio (`reviewsCreated` pasa a 5; el texto ya es dinámico) |
| Aviso para quien no es HR admin | `Only HR admins see sample reviews in Reviews and Insights. You can still answer yours in My reviews.` | sin cambio (sigue cierto) |
| Modal de `Remove` | `This deletes every sample review, with its answers and summaries. Real reviews are not affected.` | sin cambio |
| Aviso opcional tras `Add` [D 5] | — | `Summaries are generated in the background and can take a few minutes.` |

Ayuda del selector (`Teams with {n} or more people...`): sin cambio.

### 13.7 Tests

Actualizar:
- `addSampleData.test.ts`: 5 reviews (4 `CLOSED` + 1 `OPEN`), `reviewsCreated: 5`, nombres de 13.1, periodos de 13.2 con reloj falso (`NOW`) contiguos y sin solape, ventanas, `closedAt = now`, `isSample` y `createdBy` en las 5; `assignPeers` se llama una vez; `findCollaborators` una vez; evidencias: una búsqueda por persona (no por periodo); `insertSet` recibe respuestas solo de las 4 Closed; si falla `insertSet`, `removeByIds` recibe los 5 ids; encola resúmenes de las 4 Closed y no de la Open; sin presupuesto (`clock` avanza > 20 s) deja de encolar y devuelve `ok`.
- `pickSampleRating.test.ts` (nueva firma): sin evidencia nunca 1 ni 5 en ningún `k`, incluso con `selfLift`; con `random` forzado, la media crece de `k=3` a `k=0`; `competencyOrder` aplica el desplazamiento y hace `clamp`; no depende de ids.
- `buildSampleAnswers.test.ts`: toda 1 o 5 lleva ≥ 1 evidencia en cada `periodIndex`; persona sin evidencias en un periodo → 2–4 y sin evidencias solo en ese periodo; `evidenceAttachPercent` respetado con `random` forzado; `updatedAt` único por review.
- `gatherSampleEvidence.test.ts`: una llamada por persona con el rango completo; nuevo test de `splitEvidenceByPeriod`: cada candidata solo en los periodos donde tiene actividad, tope 10, un periodo vacío no afecta a los demás.
- `sqlSampleDataRepository.test.ts`: con 5 reviews, `reviews` en un solo lote y primero; lotes ≤ 100 y en serie; `removeByIds` con 5 ids genera `IN (?,?,?,?,?)` con los parámetros copiados por cada subconsulta y sin `IN ()` vacío; `removeAll` sigue en 9 sentencias.
- `sampleStatusAndRemove.test.ts` y `sampleDataEntryPoints.test.ts`: `sampleReviewCount` cuenta 5 por juego; `assertNoPeerAuthorLeak` sobre las tres respuestas.
- `crossPeriodInsights.test.ts:244-247`: ahora pide `ALL` y un sample entra en `reviews` con `isSample: true`.
- `crossPeriodThemes.test.ts`: con dos samples Closed y ≥ 3 personas con comentarios hay temas; el LLM se llama una vez y se guarda con la clave de los dos `reviewId`.
- `sampleFakes.ts` (fixtures): `NOW`, periodos, `jiraSource` que devuelve actividad en varios periodos.
- Frontend: texto de la descripción y de `SampleLabel` en `EvidenceTrend` (si hay marco de tests); comprobar en el navegador con `david-dev`.

Nuevas (reglas nuevas, AGENTS.md §7):
- `cloneSampleAssignments.test.ts`: mismas parejas y motivos en las 5 reviews, ids nuevos, 4 Closed `SUBMITTED` y Open `NOT_STARTED`; **etiquetas redistribuidas por review y por evaluado**: con `RandomSource` falso distinto por llamada, el mapa `evaluador → etiqueta` difiere entre dos reviews y cada evaluado sigue teniendo A/B/C sin repetir y sin huecos.
- `buildSampleReviews.test.ts`: fechas, nombres y ventanas de las 5 reviews; `periodFrom(k) − periodTo(k+1) = 1 día`.
- `loadCrossPeriodContext` (en `crossPeriodInsights.test.ts` o fichero nuevo `crossPeriodSamples.test.ts`): (a) HR admin ve los samples Closed ordenados por `periodTo` entre reales; (b) un manager sin reportes en el sample no los ve y no recibe `FORBIDDEN` si tiene otras reviews; (c) un visor no HR con un sample entre las reviews devueltas por el repositorio no lo recibe (defensa explícita); (d) `Last 3 reviews` devuelve los 3 más recientes y `Last 2 years` las 4; (e) una Closed de ejemplo sin respuestas se omite; (f) los bucles de `scopeReviews` y `slices` no lanzan más de 3 consultas a la vez (`mapInChunks`).
- `mapInChunks.test.ts`: orden preservado, tamaño de lote, errores se propagan.
- `aggregateAcrossReviews` / `crossPeriodInsights.test.ts`: `reviews[i].isSample` solo en samples.
- Anonimato: `JSON.stringify` de `CrossPeriodInsightsView` con samples no contiene `accountId` ni `assignmentId` de la fixture ni etiquetas de peer.

### 13.8 Reparto de ficheros (sin solapes)

**Paso 0, secuencial, `domain-impl` (fija el contrato, 3 ficheros):** `src/shared/types/crossPeriod.ts` (`isSample?`), comentarios de `src/shared/types/sampleData.ts` (5 reviews por juego), `src/sample/domain/ports.ts` (comentario de `SampleDataSet`). Con eso `ui-impl` puede empezar.

**Paso 1, en paralelo:**

| Tarea | Dueño | Ficheros |
| --- | --- | --- |
| B-sample-domain | `domain-impl` A | `src/sample/domain/sampleConstants.ts`, `services/{buildSampleReviews,cloneSampleAssignments,pickSampleRating,buildSampleAnswers,gatherSampleEvidence,addSampleData}.ts`, nuevo `services/splitEvidenceByPeriod.ts`, `__fixtures__/sampleFakes.ts` y todos los `__tests__` de `src/sample/domain/services/` |
| B-sample-infra | `domain-impl` B | `src/sample/infrastructure/__tests__/sqlSampleDataRepository.test.ts` (+ cambios mínimos en `sqlSampleDataRepository.ts` solo si algún test lo exige; lotes y `removeByIds` ya sirven para 5 reviews) |
| B-insight-general | `domain-impl` C | `src/insight/domain/services/{loadCrossPeriodContext,aggregateAcrossReviews,getMyResults}.ts`, nuevo `mapInChunks.ts`, `__fixtures__/crossPeriodFakes.ts`, `__tests__/{crossPeriodInsights,crossPeriodThemes,myResults}.test.ts`, nuevo `crossPeriodSamples.test.ts`, `mapInChunks.test.ts` |
| F-sample-ui | `ui-impl` | `static/frontend/src/features/settings/components/SampleDataSection.tsx` (descripción), `features/crossPeriod/components/EvidenceTrend.tsx` (`SampleLabel`) |

**Paso 2 (docs, `domain-impl` C al terminar):** `docs/DECISIONS.md` (anotar en D-07 líneas 229/231 que el punto 14 las sustituye; D-11 «revisado sin cambios»), `docs/ARCHITECTURE.md` (quitar `loadCrossPeriodContext` y `getMyResults` de «Pendiente de revisar» si se aplica `mapInChunks`), `docs/DEMO.md`, `docs/SEED_DATA.md`, `src/README.md`. Sin cambios en `manifest.yml`, scopes ni resolvers (`addSampleData`, `getSampleDataStatus` y `removeSampleData` no cambian de firma). `forge lint` debe pasar igual.

Orden de verificación: `npm run validate`, `forge lint`, y en `david-dev` (túnel activo): `Add` con 4, 8, 12 y 20 personas midiendo el tiempo; abrir Insights generales con `Last 3 reviews` y `Last 2 years`; comprobar `Sample`, tendencias y que Rovo no lista las de ejemplo.

### 13.9 Dudas abiertas (no decididas)

1. **Antigüedad de los datos de Jira.** Las evidencias son reales; si el site de pruebas solo tiene incidencias de las últimas semanas, los periodos `k ≥ 1` saldrán sin evidencia (notas 2–4, 0 % de evidencia) y el KPI `Ratings with evidence` será plano o solo con el último periodo. ¿Se acepta, o se prefiere otra fuente para periodos antiguos? (No se propone inventar evidencias: D-07 las quiere reales.)
2. **Paso de 91 días** frente a 90 (13.2) y **`closedAt = now`** frente a `windowCloses` (sin reintento del barrido horario).
3. **Open que se cierra sola (+30 días, D-07 punto 8).** Si quien carga respondió alguna tarea, esa review pasa a Closed con el mismo `periodTo` que la `k=0`, entra en Insights generales como quinta columna «más reciente» (desempate por `closedAt`) con menos de 3 de 3: sus KPIs salen `null` y `completion` bajo, y los KPIs de «última review» dejarían de verse. Sin respuestas se omite sola. ¿Se acepta, se desplaza el periodo de la Open o se excluyen del general las Closed de ejemplo con menos de 3 de 3?
4. **`cross_period_themes` huérfanas tras `Remove`:** se dejan (13.5.6). ¿Conforme?
5. **Aviso de resúmenes** tras `Add` (texto de 13.6) y si debe mostrarse.
6. **Etiqueta `Sample` en gráficos de Insights generales.** D-07 punto 10 pide la etiqueta «en todos los sitios donde aparece una review de ejemplo». En la tabla de `EvidenceTrend` cabe el `Lozenge`; en ejes y leyendas de gráficos (`CompetencyTrend`, `TeamTrend`, KPIs) solo hay texto, y se apoya en el prefijo `Sample –` del nombre. ¿Basta?
7. **Consultas por elemento en `loadCrossPeriodContext` y `getMyResults`:** el plan propone `mapInChunks` (sin tocar puertos). ¿O prefiere el usuario el puerto con `IN (...)`, más correcto pero con más ficheros?
8. **`SAMPLE_MAX_PEOPLE`:** 12 provisional (13.5); la decisión de D-07 es fijarlo tras medir.
9. **Nombres de las Closed** (13.1) y **descripción de `Sample data`** (13.6): borrador a aprobar.
10. **Perfiles de nota** (13.3): números inventados (media de pares ~3.1 → ~3.6 y brecha Self–Peers que se cierra); el usuario puede pedir otra forma (p. ej. descenso o bajada intermedia).

Contradicciones con DECISIONS.md: ninguna nueva. Quedan textos antiguos que punto 14 sustituye (líneas 229 y 231 de DECISIONS.md y la fila 4 de la sección 4 de este plan); el implementador debe anotarlos, no ignorarlos.
