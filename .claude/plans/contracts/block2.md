# Contrato bloque 2: FV-4 y FV-6a (sugerencias de evidencia)

Tipos: `@shared/types`. Puertos: `src/evidence/domain/{entities,ports}.ts`, `src/rovo/domain/{entities,ports}.ts`. Decisiones: D-03, D-08 (parcial), D-12. Base: `spike-d08.md` y `spike-d08b.md` (Bitbucket, Goals, `chat()`).

## Antes de W6 (orquestador)

- Instalar `@forge/llm@1.1.0` en la raíz. En `static/frontend`, declarar lo que falte (`@atlaskit/checkbox`, `@atlaskit/link`, `@atlaskit/lozenge`, `@atlaskit/textfield`). Ningún agente toca `package.json`.
- Resolver con el usuario las preguntas del final.

## Reglas

- La búsqueda, el periodo y los permisos (`asUser`) son del backend. El LLM solo elige y ordena referencias de elementos ya filtrados. Nunca puntúa ni ordena personas.
- Periodo: vale si alguna fecha de `activityDates` cae en `periodFrom..periodTo` (por día, extremos incluidos). Sin fechas = fuera.
- Enlace manual: solo se consultan las fuentes `JIRA` y `CONFLUENCE`. `FOUND` fuera de periodo o `UNVERIFIABLE`: se rechaza. Todas `NOT_RECOGNISED`: `LINK` sin comprobar, `title` = URL. Cualquier otra URL de Jira/Confluence de este site que no se pueda fechar es `UNVERIFIABLE` (provisional, pregunta 4).
- Evidencia sugerida (`suggestedByRovo: true`): se consultan las cuatro fuentes; si ninguna la reconoce, se rechaza.
- `saveAnswer` solo verifica URLs nuevas; las ya guardadas en esa respuesta se conservan sin llamadas. Solo http/https, URL ≤ 2048, título truncado a 500, sin duplicados.
- `saveAnswer` guarda aunque un 1/5 Peer no tenga evidencia (autoguardado). Lo bloquean la UI (`Next question`) y `submitAssignment` en backend.
- D-03: ningún DTO, prompt ni log lleva accountId, reviewer o `answerId`. La entrada al LLM es `EvidenceSelectionInput`: sin nombres, accountId, URLs, notas ni comentarios; nombres de participantes redactados de pregunta y títulos. Si no se pueden leer los nombres, no se llama al LLM (fallback).
- Logs: solo tipo de fuente, nombre y código del error (`logError`).

## Presupuesto de 25 s (constantes provisionales)

| Paso | Límite |
|---|---|
| Fuentes, en paralelo, cada una con su timeout (`allSettled`) | 8 s |
| LLM (`claude-haiku-5-5`, `max_completion_tokens` 600; el SDK no aborta, `Promise.race`) | 10 s |
| Identidad, SQL, nombres y margen | 7 s |
| Candidatos por fuente / mostrados | 10 / 5 (pregunta 3) |
| Evidencias por respuesta / URLs nuevas por guardado | 20 / 5 (pregunta 6) |

- Falla o vence una fuente: se sigue con las demás. Fallan las cuatro: `err('INTERNAL_ERROR')`.
- Fallback (LLM caído, vencido, salida inválida o vacía): turnos entre fuentes, cada una por actividad más reciente. Sin candidatos: `items: []`, sin llamar al LLM.
- La latencia real de `chat()` no está medida. Probar en W8; si no cabe, la alternativa (Async events) cambia este contrato.

## W6 (en paralelo, sin ficheros compartidos)

Rutas de backend relativas a `src/`. Cada tarea incluye sus `__tests__`. Los casos de uso reciben `filterByPeriod` inyectado, así ninguna tarea espera a otra.

| Tarea | Ficheros que posee | Valida |
|---|---|---|
| E-D | `evidence/domain/services/**`, `answer/domain/services/**`, `insight/domain/services/anonymizePeerAnswers.ts` | `npx jest src/evidence src/answer/domain src/insight` |
| E-I | `evidence/infrastructure/**` | `npx jest src/evidence/infrastructure` |
| E-U | `static/frontend/src/features/answerForm/evidence/**`, `static/frontend/src/ports/EvidenceApi.ts` (nuevo) | eslint de la carpeta |
| G-D | `rovo/domain/services/**` | `npx jest src/rovo/domain` |
| G-I | `rovo/infrastructure/**` | `npx jest src/rovo/infrastructure` |

Hasta W7, `npm run typecheck` puede fallar en `answer/resolvers` por las dependencias nuevas de `answer/domain/services`.

### E-D

```ts
// evidence/domain/services/filterEvidenceByPeriod.ts
export const filterEvidenceByPeriod: FilterEvidenceByPeriod;
// evidence/domain/services/validateEvidence.ts
export const ratingsRequiringEvidence: (type: AssignmentType) => readonly Rating[];
export const validateEvidence: (input: { assignmentType: AssignmentType; rating: Rating; evidenceCount: number }) => Result<true>;
export const parseEvidenceUrl: (url: unknown) => Result<string>;
// evidence/domain/services/resolveEvidence.ts
export type ResolvedEvidence = Omit<Evidence, 'id' | 'answerId'>;
export const resolveEvidence: (input: EvidenceInput & EvidencePeriod & { subjectAccountId: string },
  deps: { sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod }) => Promise<Result<ResolvedEvidence>>;
// evidence/domain/services/verifyEvidenceLink.ts
export const verifyEvidenceLink: (input: VerifyEvidenceLinkRequest & { actorAccountId: string },
  deps: { assignments: ReviewerAssignmentRepository; reviews: AssessmentReviewReader;
    sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod }) => Promise<Result<VerifyEvidenceLinkResponse>>;
// insight/domain/services/anonymizePeerAnswers.ts
export type AnonymizedPeerAnswers =
  | { hidden: true }
  | { hidden: false; peers: readonly { label: PeerLabel;
      answers: readonly { questionId: string; rating: Rating; comment?: string; evidence: readonly EvidenceView[] }[] }[] };
export const anonymizePeerAnswers: (input: { assignments: readonly Assignment[];
  answers: readonly Answer[]; evidence: readonly Evidence[] }) => AnonymizedPeerAnswers;
```

- `saveAnswer` añade deps `evidence: EvidenceRepository; sources; filterByPeriod` y devuelve `SaveAnswerResponse`; resuelve todo antes de escribir (una URL rechazada = no se guarda nada). `getAssessment` añade deps `evidence` y rellena `evidence` y `evidenceRequiredRatings`. `submitAssignment` añade deps `evidence` y rechaza Peer con 1/5 sin evidencia. Ids con `IdProvider`; actualizar `__fixtures__`.
- Acceso: reutilizar `loadOpenAssignment` (propia, review Open, no enviada). Sujeto = `revieweeId`.
- `anonymizePeerAnswers`: oculto salvo 3 asignaciones PEER no retiradas y `SUBMITTED`; orden por etiqueta; salida construida campo a campo, sin `assignmentId`, `answerId` ni ids de respuesta.
- Tests obligatorios: 1 y 5 Peer sin evidencia; 2-4 y Self sin exigencia; límites del periodo; enlaces (dentro, fuera, externo, no verificable, `javascript:`); `< 3 de 3` oculto; `findPeerAuthorLeak` sin hallazgos.

### G-D

```ts
// rovo/domain/services/suggestEvidence.ts
export const suggestEvidence: (input: SuggestEvidenceRequest & { actorAccountId: string },
  deps: { assignments: ReviewerAssignmentRepository; reviews: AssessmentReviewReader; names: ParticipantNameReader;
    sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod; rovo: RovoEvidenceGateway;
    onFailure: (stage: SourcedEvidenceType | 'NAMES' | 'LLM', error: unknown) => void;
    timeouts?: { sourceMs: number; llmMs: number } }) => Promise<Result<SuggestEvidenceResponse>>;
// rovo/domain/services/guardrailRovoOutput.ts
export const guardrailRovoOutput: (raw: unknown, allowedRefs: readonly string[], maxItems: number) => Result<readonly string[]>;
// rovo/domain/services/redactNames.ts
export const redactNames: (text: string, names: Iterable<string>) => string;
```

- Self y Peer. `reviewId` debe coincidir con la asignación y `questionId` con la review. Respuesta campo a campo, sin `activityDates`.
- Guardrail: solo `{ refs: string[] }` (string JSON u objeto), sin claves extra, refs conocidas, sin duplicados, ≤ `maxItems`. Cualquier otra cosa = error y fallback. Así no pasan notas, rankings, personas ni elementos fuera de periodo. Guardrails de texto libre (resúmenes): W9.
- Tests: fuente caída o lenta; LLM caído, lento o inválido; fuera de periodo nunca devuelto; entrada al LLM sin nombres ni accountId.

### G-I

- `rovo/infrastructure/{jira,confluence,bitbucket,goal}EvidenceSource.ts`: exportan `jiraEvidenceSource`, `confluenceEvidenceSource`, `bitbucketEvidenceSource`, `goalEvidenceSource` (`EvidenceSource`).
- `rovo/infrastructure/evidenceSources.ts`: `export const evidenceSources: readonly EvidenceSource[]`.
- `rovo/infrastructure/forgeLlmRovoGateway.ts`: `export const forgeLlmRovoGateway: RovoEvidenceGateway`.
- **Cambio del 2026-11-29 (manda sobre el resto):** `list` de las cuatro fuentes usa solo Teamwork Graph. Jira: `atlassianUserAssignedJiraWorkItems` y `atlassianUserReportedJiraWorkItems`, con `activityDates` = `createdAt`, `resolvedAt`. Confluence: `atlassianUserWorkQuery` filtrando páginas, pendiente de la prueba en el site. `findByUrl` de Jira y Confluence sigue con una llamada REST puntual para el enlace pegado.
- **Prueba en el site (2026-11-29, usuario actual):** `atlassianUserWorkQuery` devuelve `JiraWorkItem` (66, solo `createdAt`), `ConfluencePage` (7, `createdAt` y `lastUpdatedAt`) y `ConfluenceComment`; 3 páginas de 25, 2,7 s en total (paginar hasta agotar, con tope, dentro de los 8 s). Confirmado para Confluence. `reported` devuelve 22 incidencias; `assigned`, PR y goals salieron vacíos (no se sabe si por falta de datos). `confluencePageContributors` y `confluencePageCreator` devuelven usuarios, sin fechas. Comentarios de Jira sin probar: falta el scope `read:graph:issue-comment:jira` (sin él la respuesta es vacía y sin error); expone `author` y `createdAt`.
- **Segunda prueba (v7, con `read:graph:issue-comment:jira`):** `jiraWorkItemComments` sobre 22 incidencias, sin errores y sin resultados; el site no tiene comentarios ni incidencias resueltas en ellas (comprobado por JQL), así que comentarios y `resolvedAt` siguen sin verificar. `atlassianUserWorkQuery` **repite elementos** (66 entradas para 22 incidencias distintas): deduplicar por `id` en todas las fuentes que la usen.
- **Comentarios confirmados (2026-11-29):** con un comentario de prueba, `jiraWorkItemComments` devuelve `JiraWorkItemComment` con `createdAt` y `author`; también aparece en `atlassianUserWorkQuery`, junto con su incidencia aunque la reporte otra persona. `since` es relativo a hoy: filtrar `createdAt` en backend. El id del autor se lee con `author { ... on AtlassianUser { id } }` (verificado). `resolvedAt` sigue sin verificar.
- Todo `asUser`; validar el accountId antes de JQL/CQL/ARI; comparar el host exacto del site antes de consultar una URL (nunca `fetch` a la URL pegada). `externalId`: clave Jira, id de página, id de PR, id de goal. `detail` ausente (pregunta 1).
- Bitbucket: TWG `atlassianUserPullRequests`; `activityDates` = `createdAt`, `lastUpdatedAt`; solo `provider` Bitbucket y PR del sujeto como autor o revisor según permita la introspección. Goals: `atlassianUserGoalsAndProjects` + `atlassianGoalUpdates` (máx. ~10 goals, solo los que el sujeto posee o actualiza); `activityDates` = `createdAt` del goal y de sus updates, no `updatedAt`; URL del update del periodo o del goal.
- `findByUrl` de Bitbucket y Goals: buscar en los elementos del sujeto y comparar URL; si no está, `NOT_RECOGNISED`.
- Updated en Jira/Confluence/PR es solo la última modificación: un elemento tocado en el periodo y después puede quedar fuera (límite; reportar).
- Si una fuente no es viable en el site: devolver `[]` con `TODO(D-08)` y reportar. No modificar `assignment/infrastructure`.

### E-I

- `evidence/infrastructure/sqlEvidenceRepository.ts`: `export const sqlEvidenceRepository: EvidenceRepository`. La tabla `evidence` ya existe (sin DDL nuevo). `replaceForAnswer` = delete + inserts, una query por statement (no atómico).

### E-U

```ts
// ports/EvidenceApi.ts
export interface EvidenceApi {
  suggestEvidence(request: SuggestEvidenceRequest): Promise<Result<SuggestEvidenceResponse>>;
  verifyEvidenceLink(request: VerifyEvidenceLinkRequest): Promise<Result<VerifyEvidenceLinkResponse>>;
}
// features/answerForm/evidence/EvidencePanel.tsx
export interface SelectedEvidence extends EvidenceCandidateView { readonly suggestedByRovo: boolean }
EvidencePanel(props: { api: EvidenceApi; reviewId: string; assessment: AssessmentFormView;
  question: AssessmentQuestionView; selected: readonly SelectedEvidence[]; isDisabled: boolean;
  onChange: (next: readonly SelectedEvidence[]) => void })
// features/answerForm/evidence/EvidenceStatus.tsx
EvidenceStatus(props: { rating?: Rating; requiredRatings: readonly Rating[]; attachedCount: number })
// features/answerForm/evidence/needsEvidence.ts
needsEvidence(rating: Rating | undefined, requiredRatings: readonly Rating[], attachedCount: number): boolean
```

- Textos del PNG 07 (no del OCR): `Suggested by Rovo`, `from Teamwork Graph`, `Evidence for this question`, `Lucía's work between Jul 1 and Dec 31 related to delivery. Tick what supports your rating. Open any item to check it.`, `+ Add evidence by link`, `A 5 needs evidence. 2 items attached — you can submit this answer.` Etiquetas `Jira · KEY`, `Confluence page`, `Bitbucket · PR #n`, `Goal`. Lo no visible en el PNG: pregunta 2.
- Los elementos guardados o pegados que no estén en las sugerencias también se muestran marcados. Violeta solo en la etiqueta de Rovo. Enlaces `target="_blank" rel="noopener noreferrer"`.
- `reviewId` es prop: `AssessmentFormView` no lo trae (pregunta 9).

## W7 (en paralelo)

| Tarea | Ficheros que posee |
|---|---|
| R2 | `src/{evidence,rovo,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` |
| U2 | `static/frontend/src/{ports,adapters,app}/**`, `static/frontend/src/features/answerForm/{AssessmentForm.tsx,components/**,hooks/**,use-cases/**}`, `static/frontend/src/features/myReviews/**`, `static/frontend/src/pages/**` |

### R2

| Fichero (`functionKey` = nombre) | Permiso | Firma |
|---|---|---|
| `rovo/resolvers/suggestEvidence.ts` | `guardReviewer` + reviewer en el caso de uso | `<SuggestEvidenceRequest, Result<SuggestEvidenceResponse>>` |
| `evidence/resolvers/verifyEvidenceLink.ts` | igual | `<VerifyEvidenceLinkRequest, Result<VerifyEvidenceLinkResponse>>` |
| `answer/resolvers/{saveAnswer,getAssessment,submitAssignment}.ts` | igual | pasar `evidence`, inyectar deps, validar la forma del payload |
| `rovo/resolvers/suggestEvidenceAction.ts` | ver abajo | `handler(payload, context): Promise<Result<SuggestEvidenceResponse>>` |

Acción Rovo (fusionar en `manifest.yml`; confirmar claves y scopes con la MCP de Forge y `forge lint`):

```yaml
modules:
  llm:
    - key: fairview-llm
      model: [claude]
  rovo:agent:        # conservar lo existente
    - key: fairview-agent
      actions: [suggest-evidence]
  action:
    - key: suggest-evidence
      name: Suggest evidence
      function: fairview-suggest-evidence
      actionVerb: GET
      description: Returns work evidence inside the review period for one question. Never ratings or authors.
      inputs:
        reviewId: { title: Review ID, type: string, required: true, description: Review identifier }
        questionId: { title: Question ID, type: string, required: true, description: Question identifier }
        assignmentId: { title: Assignment ID, type: string, required: false, description: Own assignment. Defaults to the self-review }
  function:
    - key: fairview-suggest-evidence
      handler: rovo/resolvers/suggestEvidenceAction.handler
```

- Scopes nuevos esperados: `read:graph:pull-request:external`, `read:graph:goal-update:atlassian` (quizá `read:graph:project:atlassian`).
- La acción toma el actor del `context` (ruta sin verificar), nunca de inputs; sin actor: `FORBIDDEN`. Ejecuta `runMigrations`, resuelve la asignación (la dada o la `SELF` del actor en `reviewId`) y llama al mismo caso de uso. Devuelve `Result`, no lanza, no añade nombres ni datos del sujeto.
- Tests: reviewer ajeno = `FORBIDDEN` en los resolvers y la acción; auditoría con `findPeerAuthorLeak` y búsqueda del accountId en todas las respuestas y en `console.error`.

### U2

Adapter `@forge/bridge` de `EvidenceApi` y montaje del panel. `AnswerDraft` incluye la evidencia y cada guardado la envía completa (el saver sustituye por pregunta); sin rating queda en local, como el comentario; si el backend rechaza una URL, mostrar el error y quitarla de la cola. Bloquear `Next question` y `Submit` con `needsEvidence`.

## Riesgos de anonimato

- Un enlace elegido o pegado por un peer puede identificarle cuando FV-5 lo muestre (documento propio, URL con datos personales). Resuelto el 2026-11-30 (pregunta 7): FV-5 no muestra las evidencias de compañeros una a una, solo cuántas respuestas las llevan.
- La redacción no cubre apodos ni nombres de no participantes presentes en títulos.
- La búsqueda usa permisos del reviewer: lo adjuntado puede ser invisible para quien lo lea después (queda el título guardado).

## Resuelto el 2026-11-29 (confirmado por el usuario; manda sobre las preguntas 1-6, 8, 9 y 11)

1. Las tarjetas no muestran línea de detalle en el MVP.
2. Textos:
   - Aviso: `A 5 needs evidence. Attach at least one item to continue.`
   - Enlace rechazado: `This link can't be added. It's outside the review period or can't be checked.`
   - Formulario de enlace: campo `Link`, botones `Add` y `Cancel`.
   - Panel: `Looking for evidence…`, `No suggestions found.`, `Suggestions couldn't be loaded.`
   - Frase en Self: `Your work between Jul 1 and Dec 31 related to delivery. Tick what supports your rating.` (fechas y competencia según la review y la pregunta).
3. Máximo 5 sugerencias. Si falla el LLM, la lista sin ordenar por IA se muestra bajo el mismo título `Suggested by Rovo`. **Sustituido el 2026-11-30:** con `selectedByRovo: false` la etiqueta es `Recent activity` (ver `docs/DECISIONS.md`).
4. Los enlaces del site que no se pueden fechar se rechazan.
5. Título de un enlace externo: la URL.
6. Máximo 20 evidencias por respuesta.
8. Un 1/5 sin evidencia cuenta como respondido, pero no deja enviar.
9. Se añade `reviewId` a `AssessmentFormView`.
11. PR: última actualización en lugar de fusión. Goal: creado o actualizado en el periodo.

Confirmado después de W6: etiqueta `Link` para enlaces externos; los comentarios de Jira del sujeto cuentan en `activityDates` (cambia el «Cambio del 2026-11-29» de G-I; W7 añade `read:graph:issue-comment:jira`).

Confirmados también los textos `1 item attached` y `A 1 needs evidence. …`.

10 (resuelta, manda sobre la sección de la acción Rovo en W7): `reviewId` y `questionId` son opcionales. El actor sale del `context`, nunca de inputs. Si solo hay una asignación propia pendiente y una pregunta posibles, se usan; si hay varias, la acción devuelve la lista (nombre de la review, persona evaluada y competencia), solo de las asignaciones del propio actor. Se permite aquí el nombre de la persona evaluada. Prompts definitivos pendientes.

Añadido a la 10 el 2026-11-30: identificadores que no corresponden a nada propio del actor (inexistentes, inventados o ajenos) se ignoran y se devuelve la lista de sus asignaciones pendientes, aunque solo haya una opción; la respuesta es idéntica para inexistente y ajeno. Sin nada pendiente, `NOT_FOUND`; sin actor, `FORBIDDEN`; un fallo interno no se convierte en lista. Manda sobre el `FORBIDDEN` por reviewer ajeno en la acción.

7 (resuelta el 2026-11-30, D-03): en FV-5 las evidencias de compañeros no se muestran una a una, solo cuántas respuestas las llevan.

## Preguntas abiertas (`TODO(D-08)`, `docs/DECISIONS.md`)

1. Línea de detalle de cada tarjeta (`Done Sep 14 · …`): qué datos y textos por fuente. Hasta entonces no se pinta.
2. Textos no definidos: aviso con 1/5 sin evidencia (y variantes de `A 5` y del singular), rechazo de un enlace, campo y botones de `+ Add evidence by link`, panel cargando, vacío o con error, frase del panel en Self.
3. Máximo de sugerencias (propuesta: 5, como el PNG) y si el fallback sin LLM puede mostrarse bajo `Suggested by Rovo`.
4. Enlaces del site que no son issue ni página (tableros, espacios, goals, blogs) o que el usuario no puede ver: propuesta, rechazar.
5. Título de un enlace externo: propuesta, la URL.
6. Límite de evidencias por respuesta (propuesta técnica: 20).
7. Evidencia peer que identifique al autor al mostrarse en FV-5: aviso, filtro o riesgo aceptado.
8. Un 1/5 sin evidencia, ¿cuenta como respondido al reanudar y en `x of 5`? Hoy sí.
9. ¿Se añade `reviewId` a `AssessmentFormView`? (No es sensible.)
10. Acción Rovo: cómo obtiene el usuario del chat `reviewId` y `questionId`. Prompts definitivos pendientes.
11. Aproximaciones de periodo: PR sin `mergedAt` (se usa `lastUpdatedAt`); goal válido por creación o update en el periodo.
