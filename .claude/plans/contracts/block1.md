# Contrato bloque 1: FV-2 y FV-3

Tipos: `@shared/types` (`api.ts`, `domain.ts`). Puertos: `src/{assignment,review,answer}/domain/ports.ts`. Decisiones: `docs/DECISIONS.md`.

## Antes de W2 (orquestador)

- Instalar en `static/frontend` las dependencias ADS que falten: `@atlaskit/modal-dialog`, `@atlaskit/tooltip` (A-U), `@atlaskit/radio`, `@atlaskit/textarea` (B-U) y `@atlaskit/lozenge` / `@atlaskit/avatar` si no están declarados. Ningún `ui-impl` toca `package.json`.
- Hecho: puntos de producto resueltos (ver «Decisiones de producto»).

## Reglas comunes

- Ningún DTO de evaluación lleva `accountId`. El actor sale de `jiraIdentityProvider`, nunca del payload.
- Si falta un nombre visible: `err('INTERNAL_ERROR', …)`. Nunca usar el accountId como nombre.
- Casos de uso: `(input, dependencies) => Promise<Result<T>>`.
- Manager sin resolver (D-04); la regla de exclusión se mantiene y se prueba.

## Puertos: quién implementa (todos definidos ya por C1)

| Puerto | Definido en | Implementa | Export |
|---|---|---|---|
| `CollaborationSignalsGateway` (`TeamworkGraphGateway` es alias) | assignment/domain/ports.ts | A-I `assignment/infrastructure/collaboratorsGateway.ts` | `teamworkGraphCollaboratorsGateway` (mismo nombre) |
| `ReviewLaunchRepository` | review/domain/ports.ts | A-I `review/infrastructure/sqlReviewRepository.ts` | `sqlReviewLaunchRepository` |
| `Clock` (review y answer) | ports.ts de cada entidad | R1, en la composición | `{ now: () => new Date().toISOString() }` |
| `AnswerRepository` | answer/domain/ports.ts | B-I `answer/infrastructure/sqlAnswerRepository.ts` | `sqlAnswerRepository` |
| `ReviewerAssignmentRepository` | answer/domain/ports.ts | B-I `answer/infrastructure/sqlReviewerAssignmentRepository.ts` | `sqlReviewerAssignmentRepository` |
| `ParticipantNameReader` | answer/domain/ports.ts | B-I `answer/infrastructure/participantNameReader.ts` | `participantNameReader` |
| `AssessmentReviewReader` | answer/domain/ports.ts | ya lo cumple `sqlReviewRepository` | R1 lo inyecta |

## W2 (en paralelo, sin ficheros compartidos)

Rutas de backend relativas a `src/`; de frontend, a `static/frontend/src/`. Cada tarea incluye sus `__tests__`.

| Tarea | Ficheros que posee | Firmas y reglas |
|---|---|---|
| A-D | `assignment/domain/services/**`, `review/domain/services/launchReview.ts` (+ test) | `assignPeers` mantiene su firma. Etiquetas A/B/C por barajado determinista con semilla `reviewId+revieweeId`. Motivo: señales > 0 unidas con ` · ` (ver decisión 1). `launchReview(input: LaunchReviewRequest, deps: { reviews: ReviewLaunchRepository; clock: Clock }): Promise<Result<Review>>`; `NOT_FOUND` si no existe, `VALIDATION_ERROR` si no es Draft o `markLaunched` devuelve false |
| A-I | `assignment/infrastructure/**`, `review/infrastructure/{sqlReviewRepository,sqlReviewPeopleRepository,reviewViewBuilder}.ts`, `participant/infrastructure/**` | Gateway según `spike-d10.md`. `sqlReviewLaunchRepository`: `UPDATE … WHERE id = ? AND status = 'DRAFT'`. `sqlReviewPeopleRepository` copia `reason` a `AssignedPeerView`; `reviewViewBuilder` lo copia a `ReviewPeerView` solo si la review es Draft (con test). `listManagers` sin consulta persistida (D-04) |
| A-U | `features/reviewDetail/**`, `features/reviews/hooks/useReviewDetail.ts`, `ports/ReviewLaunchApi.ts` (nuevo) | `interface ReviewLaunchApi { launchReview(request: LaunchReviewRequest): Promise<Result<LaunchReviewResponse>> }`. `ReviewDetail` recibe prop opcional `launchApi?: ReviewLaunchApi`; sin ella el botón sigue deshabilitado. Tras lanzar: actualizar la review y abrir Insights (`No insights yet`). `reason` en tooltip del chip |
| B-D | `answer/domain/services/**` | Ver firmas debajo |
| B-I | `answer/infrastructure/**`, `review/infrastructure/sqlReviewCompletionRepository.ts` | Los tres adapters de la tabla de puertos. Upsert: buscar por `assignment_id` + `question_id` y luego update o insert (la tabla no tiene índice único). **Corregir completitud**: hoy cuenta como enviada cualquier asignación con respuestas; debe contar `status = 'SUBMITTED' AND removed_at IS NULL` (con test) |
| B-U | `features/{myReviews,answerForm}/**`, `pages/{MyReviewsPage,AssessmentPage}.tsx`, `ports/AssessmentApi.ts` (nuevo) | Port y props debajo. Adapter falso en `features/myReviews/fakeAssessmentApi.ts` |

### B-D

```ts
// buildMyAssignments.ts
buildMyAssignments(input: { actorAccountId: string; reviewId?: string },
  deps: { assignments; reviews; answers; names }): Promise<Result<MyAssignmentsView>>
// getAssessment.ts
getAssessment(input: { actorAccountId: string; assignmentId: string },
  deps: { assignments; reviews; answers; names }): Promise<Result<AssessmentFormView>>
// saveAnswer.ts
saveAnswer(input: SaveAnswerRequest & { actorAccountId: string },
  deps: { assignments; reviews; answers; ids; clock }): Promise<Result<Answer>>
// submitAssignment.ts
submitAssignment(input: SubmitAssignmentRequest & { actorAccountId: string },
  deps: { assignments; reviews; answers }): Promise<Result<SubmitAssignmentResponse>>
// resumeAtFirstUnanswered.ts
resumeAtFirstUnanswered(questions: readonly Question[], answers: readonly Answer[]): number
```

- Tipos de `deps`: `assignments: ReviewerAssignmentRepository`, `reviews: AssessmentReviewReader`, `answers: AnswerRepository`, `names: ParticipantNameReader`, `ids: IdProvider`, `clock: Clock`.
- Asignación inexistente o retirada: `NOT_FOUND`. De otro reviewer: `FORBIDDEN`. Review no Open o asignación ya enviada (get, save, submit): `VALIDATION_ERROR`.
- `saveAnswer`: rating entero 1–5, pregunta de esa review, comentario vacío = ausente; la primera respuesta pasa la asignación a `IN_PROGRESS`.
- `submitAssignment`: todas las preguntas respondidas.
- Cards: solo reviews Open con pendientes; Self primero; `status` `NOT_STARTED` si `answeredCount` es 0.
- `anonymousToName`: primer nombre del reviewee (wireframe 07, `Anonymous to Lucía`).

### B-U: port y páginas

```ts
// ports/AssessmentApi.ts
export interface AssessmentApi {
  getMyAssignments(request?: GetMyAssignmentsRequest): Promise<Result<GetMyAssignmentsResponse>>;
  getAssessment(request: GetAssessmentRequest): Promise<Result<GetAssessmentResponse>>;
  saveAnswer(request: SaveAnswerRequest): Promise<Result<SaveAnswerResponse>>;
  submitAssignment(request: SubmitAssignmentRequest): Promise<Result<SubmitAssignmentResponse>>;
}
// páginas
MyReviewsPage(props: { api: AssessmentApi; onOpenAssessment: (assignmentId: string) => void })
AssessmentPage(props: { api: AssessmentApi; assignmentId: string; onBack: () => void })
```

- No se puede guardar un comentario sin rating (`Answer.rating` obligatorio): queda en estado local hasta elegir nota.
- Botón `Start` si `NOT_STARTED`, `Continue` si `IN_PROGRESS`.
- Fuera de este bloque: tabla `My results` (FV-8), panel de evidencias y `+ Add evidence by link` (bloque 2).

## W3 (R1 y U1 en paralelo)

| Tarea | Ficheros que posee | Contenido |
|---|---|---|
| R1 | `{assignment,review,answer}/resolvers/**`, `app/resolvers.ts`, `manifest.yml` | `review/resolvers/launchReview.ts` (`guardHrAdmin`, caso de uso, devuelve `reviewViews.buildDetail`); `answer/resolvers/{getMyAssignments,getAssessment,saveAnswer,submitAssignment}.ts` y `guardReviewer.ts` (`runMigrations` + identidad). `functionKey` = nombre del fichero. Scopes de `spike-d10.md` |
| U1 | `static/frontend/src/{ports,adapters,app}/**`, `pages/ReviewsPage.tsx`, borrado de `features/myReviews/fakeAssessmentApi.ts` | Adapters `@forge/bridge` de `ReviewLaunchApi` y `AssessmentApi`; pasar `launchApi` a `ReviewDetail`; rutas `My reviews` y formulario en `App.tsx` |

## Decisiones de producto (confirmadas por el usuario, 2026-11-28)

No dejar `TODO` para estos puntos.

1. Motivo (A-D): `N shared work items · M comments · N co-edited pages · N shared goals`, omitiendo las señales a 0. Textos en una constante. `Same team` se mantiene para el fallback.
2. Modal de Launch (A-U): título `Launch review?`, texto `Reviews will appear in My reviews. This can't be undone.`, botones `Cancel` y `Launch review`.
3. A-U quita el subtítulo `Launch emails each person…` de `features/reviewDetail/ReviewDetail.tsx` (D-01).
4. Botón de envío final del formulario (B-U): `Submit`.
5. Formulario Self (B-U): el mismo que Peer, con etiqueta `Self` y sin `Anonymous to X`. La etiqueta junto al periodo usa `reviewName`.
6. Responder solo exige review Open; no se valida `windowOpens`/`windowCloses` (el cierre por fecha llega en FV-5).
7. Tras enviar no se puede editar. `reason` se expone solo en Draft (D-03).
8. Estado vacío de Insights en Draft: `Launch the review to add each self-review and assigned peer review to My reviews.` (ya aplicado).
9. Textos añadidos por B-U (`No pending reviews`, `Saving…`, `Saved`, errores y cargas) se mantienen; botones como el PNG (`Save`, `Next question`).
10. R1: si falla una fuente de señales al guardar el borrador, el resolver devuelve un error claro y se puede reintentar guardando; no deben quedar asignaciones antiguas como si fueran válidas. Hoy `saveReviewWithPeople` ya ha guardado review y participantes cuando falla el gateway.

## Notas de W2 para W3 y W4

- R1: añadir scopes `read:jira-work`, `search:confluence`, `read:graph:goal:atlassian` (sin verificar con la MCP de Forge); `read:graph:{worker,position}:external` ya no se usan.
- R1: los casos de uso de `answer` no capturan excepciones de adapters; los resolvers sí deben hacerlo. `ParticipantNameReader` consulta Teamwork Graph `asUser` como el reviewer.
- W4: probar señales y tiempos en el site (query de objetivos sin ejecutar; límite 25 s); doble autoguardado sin índice único puede duplicar respuestas; `listTeamMembers` pide 25 sin paginar; un participante sin nombre hace fallar listado y detalle.
- W4 (visual): el radio de la escala va al lado del número, no encima (wireframe 07); un comentario sin nota se pierde al salir.

## Riesgos y huecos

- La asignación se ejecuta en `saveDraftReview` (no en launch): con REST/CQL puede superar los 25 s del resolver. Medir en W4.
- FV-3 «evidencias opcionales con URL» no se cumple en el bloque 1; llega en el bloque 2.
- Hasta el bloque 2, una evaluación Peer con 1 o 5 se puede enviar sin evidencia (FV-4).
- `sqlReviewPeopleRepository` usa hoy el accountId como nombre si falta (`?? participant.accountId`): A-I debe revisarlo sin inventar texto.
