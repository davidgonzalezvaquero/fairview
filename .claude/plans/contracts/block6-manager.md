# Contrato bloque 6: manager elegido a mano (F3, D-04)

Aprobado por el usuario el 2026-12-01 (diseño y textos `Select a manager`, `—`, `Reviews with your team`, `Review`, `Period`, `Status`, `Your manager never reviews you as a peer.`). Cualquier otro texto: ver «Preguntas abiertas». `saveReviewWithPeople.ts` y `listTeams.ts` tienen cambios de formato sin commitear ajenos a esta tarea: se editan encima, sin revertirlos.

**Por qué `accountId` viaja en `searchUsers`/`setManager`:** es el id de un candidato a manager (no autor peer, D-03), el mismo que Jira ya muestra al HR admin en su buscador; vive solo en ese par de llamadas y ningún otro DTO (ni `ReviewPersonView`) lo lleva. El hook `guard.mjs` pedirá confirmación en esos ficheros: es esperado.

## Tipos (`src/shared/types`, los escribe backend primero; frontend depende solo de esto)

```ts
// domain.ts: ReviewPersonView gana un campo; nada más cambia.
readonly personKey?: string; // Solo en Draft. Mismo valor que sha256PersonKeyProvider.keyFor(reviewId, accountId).
// managerName sigue siendo el nombre del manager o ausente.

export interface UserCandidateView { readonly accountId: string; readonly displayName: string }
export type TeamReviewStatus = Exclude<ReviewStatus, 'DRAFT'>;
export interface TeamReviewView {
  readonly id: string; readonly name: string;
  readonly periodFrom: IsoDateTime; readonly periodTo: IsoDateTime;
  readonly status: TeamReviewStatus;
}
// api.ts
export interface SearchUsersRequest { readonly query: string }
export interface SearchUsersResponse { readonly users: readonly UserCandidateView[] }
export interface SetManagerRequest {
  readonly reviewId: string; readonly personKey: string;
  readonly managerAccountId: string | null; // null = quitar manager (P1)
}
export interface SetManagerResponse { readonly review: ReviewDetailView; readonly recalculated: boolean }
export type ListTeamReviewsRequest = EmptyRequest;
export type ListTeamReviewsResponse = readonly TeamReviewView[];
```

## Resolvers

| `functionKey` | Permiso (backend) | Errores |
|---|---|---|
| `searchUsers` | `guardHrAdmin` | `FORBIDDEN`; `VALIDATION_ERROR` si `query` no es string; `INTERNAL_ERROR` si Jira falla |
| `setManager` | `guardHrAdmin`; review `DRAFT` | `NOT_FOUND` (review o `personKey` desconocidos); `VALIDATION_ERROR` (no Draft; manager = la propia persona; usuario inexistente o inactivo); `INTERNAL_ERROR` (señales TWG fallan: no se escribe nada) |
| `listTeamReviews` | `guardInsightViewer`; solo reviews `OPEN`/`CLOSED` con algún participante cuyo `manager_account_id` = actor (también para HR admin) | `INTERNAL_ERROR` |

- `searchUsers`: con texto, `GET /rest/api/3/user/search?query=…&maxResults=20` con `asUser()`; orden de Jira. *(Cambiado el 2026-12-02, ver D-04 en `docs/DECISIONS.md`.)* Con `query.trim()` vacío → `UserSearch.listUsers()`: `GET /rest/api/3/users/search?startAt=…&maxResults=100` con `asUser()`, hasta 100 personas y como mucho 5 páginas, ordenadas por nombre. En ambos casos, solo `accountType === 'atlassian'` y `active`.
- `setManager`: resuelve la persona por `personKey` entre los participantes; valida el manager con `UserNameReader` (debe tener nombre). Guarda `manager_account_id`. **Recálculo:** solo si el manager elegido es hoy un peer activo (no retirado) de esa persona → `assignPeers` de toda la review con los participantes actualizados (managers excluidos), escrito igual que en `saveReviewWithPeople` (vaciar, participantes, no-SELF, SELF al final). Si no, no toca asignaciones. Devuelve `buildDetail` y `recalculated`.
- Todos: `Result<T>`, sin excepciones, `logError` sin ids de persona; `assertNoPeerAuthorLeak` en `listTeamReviews`. Registrar en `src/app/resolvers.ts`. Sin cambios en `manifest.yml` (`read:jira-user` ya está).

## Backend (`domain-impl`): posee `src/**`

- `src/shared/types/{domain,api}.ts`, lo primero; `ui-impl` empieza después.
- `src/participant/domain/ports.ts`: `UserSearch.searchUsers(query)` y `UserSearch.listUsers()`, ambos `Promise<readonly { accountId: string; displayName: string }[]>`; `ParticipantRepository.setManager(reviewId, accountId, managerAccountId?)`.
- `src/participant/infrastructure/{jiraUserSearch.ts, sqlParticipantRepository.ts}`, `src/participant/domain/services/searchUsers.ts`, `src/participant/resolvers/searchUsers.ts`.
- `src/review/domain/services/setParticipantManager.ts` (+ helper opcional `replaceReviewAssignments.ts`, compartido con `saveReviewWithPeople.ts`), `src/review/resolvers/setManager.ts`, `src/review/infrastructure/dependencies.ts`.
- `saveReviewWithPeople.ts`: deja de usar `directory.listManagers`; con `input.id` conserva el `managerAccountId` guardado de cada miembro que sigue en la review y se lo pasa a `assignPeers`.
- `sqlReviewPeopleRepository.ts`: nombre del manager con `UserNameReader.listDisplayNames(managerIds)` (sin nombre → ausente, no error). `reviewViewBuilder.ts`: `personKey` solo en Draft.
- `src/insight/domain/services/listTeamReviews.ts`; `InsightReviewRepository.listReviewsManagedBy(accountId)` (SQL con `JOIN participants`, `DISTINCT`, `OPEN`/`CLOSED`, mismo orden que `listReviews`); `src/insight/resolvers/listTeamReviews.ts`.
- `loadInsightContext.ts`: no HR + review `DRAFT` → `FORBIDDEN` (hoy pasa el scope y responde `VALIDATION_ERROR`, lo que revela que existe).
- `sqlParticipantRoleRepository.ts`: `MANAGER` solo si gestiona a alguien en una review no `DRAFT` (JOIN `reviews`); si no, una Draft daría `Insights` en el menú.

**Tests (AGENTS.md §7):** `setParticipantManager`: la propia persona → error; no Draft → error; manager que no es peer → sin recálculo, asignaciones intactas; manager peer activo → recálculo completo y no es peer de esa persona; peer retirado no cuenta; fallo de señales → nada escrito. `saveReviewWithPeople`: re-guardar conserva managers manuales; miembro nuevo sin manager; el recálculo excluye al manager. `assignPeers`: manager nunca peer (comprobar el existente). Permisos: `searchUsers`/`setManager` rechazan a quien no es HR; `getReview`/`removePeer`/`launchReview`/`closeReview` siguen rechazando al manager; rol `MANAGER` ignora Drafts. `listTeamReviews`: sin Drafts, sin reviews ajenas, sin `accountId`. Manager en `getInsights`/`getPersonAnswers`/`getReviewThemes`: solo sus reportes, `calibration` ausente, persona ajena → `NOT_FOUND`, Draft → `FORBIDDEN`. `ReviewPersonView` nunca lleva `accountId` ni id del manager.

## Frontend (`ui-impl`): posee `static/frontend/**` y la fila D-11 de `docs/DECISIONS.md`

- `ports/FairviewApi.ts` + `adapters/forgeBridgeFairviewApi.ts`: `searchUsers`, `setManager`. `ports/InsightsApi.ts` + `adapters/forgeBridgeInsightsApi.ts`: `listTeamReviews`.
- `PeopleTab.tsx`, en Draft: columna `Manager` = `AsyncSelect` de `@atlaskit/select` (como `HrGroupForm`), placeholder `Select a manager`, valor `managerName`, `isClearable` solo si se aprueba P1. Fuera de Draft: `managerName ?? '—'`. Clave de fila: `personKey ?? displayName`. Cablear en `ReviewDetail.tsx` / `useReviewDetail.ts` (la vista se sustituye por `response.review`).
- Rutas `/insights/reviews/<id>` y `/insights/reviews/<id>/people/<personKey>`. `types/personRoute.ts`: `PersonRoute.base: 'reviews' | 'insights'`, parsea ambos patrones. `types/reviewRoute.ts`: `parseTeamReviewId`, `toTeamReviewPath`. `usePersonRoute.ts` recibe el `menu`: `base 'reviews'` exige `reviews`, `base 'insights'` exige `insights`; las vueltas atrás van a la ruta de su base. `App.tsx`, `SectionContent.tsx`: pasan `teamReviewId`.
- `CrossPeriodInsightsPage.tsx`: encima de lo actual, bloque `Reviews with your team` con `DataTable` `Review` (`TextLink`), `Period` (`formatPeriod`), `Status` (`StatusLozenge`); solo si la lista no está vacía (sin texto de vacío).
- `pages/TeamReviewInsightsPage.tsx` (nueva): cabecera con nombre y estado (de `getInsights`) + `InsightsTab`; sin pestañas ni Share/Launch/Close/Edit. Comprobar que nada bajo `InsightsTab` llama a resolvers solo HR.
- `PersonAnswers.tsx`: con `base 'insights'`, la miga raíz lleva a `/insights` (texto: P2).
- `reviewRulesTopics.ts`: `Your manager never reviews you as a peer.` como tercera regla de `Who reviews whom`. D-11: fila «El manager nunca evalúa como compañero | La elección del manager (D-04) o `assignPeers`» y quitar «la exclusión del manager» de la nota final.
- `Anonymity` sigue siendo cierto; el usuario aprobó (P4) añadir al final `Managers see the results of the people who report to them, with the same rules.` Aplicarlo y reflejarlo en la tabla D-11.
- `PeopleTab`: `isClearable` activo (P1). Mensaje de error y aviso de recálculo: ver «Resueltas».

## Verificación manual en david-dev (tras `forge deploy`, con confirmación)

1. HR admin, Draft → People: elegir manager en `Select a manager`; recargar: sigue. Re-guardar en el wizard: sigue.
2. Manager = peer asignado de esa persona: sale de sus peers y se recalcula la asignación. Manager no peer: los peers no cambian.
3. Manager = la propia persona: error. Usuario no HR: `searchUsers`/`setManager` → `FORBIDDEN`.
4. Lanzar. Como el manager: menú `Insights`, bloque `Reviews with your team` sin Drafts; al abrir, solo sus reportes, sin calibración ni pestañas; `View answers` en `/insights/reviews/.../people/...` y vuelta atrás.
5. Manager solo en una Draft: sin `Insights`. `/reviews/<id>` como manager: no abre el detalle.
6. DevTools: ninguna respuesta salvo `searchUsers` contiene `accountId`.

## Resueltas (usuario, 2026-12-01: «me valen», todas las propuestas aceptadas)

P1 sí, quitar manager (`managerAccountId: null`, sin recálculo). P2 miga `Insights` > nombre de la review. P3 error `A person can't be their own manager.` y aviso tras recalcular `Peers were reassigned because the manager was one of them.` (el backend lo señala con `recalculated: true`; el frontend lo pinta). P4 aplicar la frase de `Anonymity`. P5 aceptado. P6 `No options` por defecto. Textos adicionales: ninguno; si hace falta otro, no inventarlo: preguntar a quien te lanzó.

## Preguntas abiertas (histórico, ya resueltas arriba)

- P1. ¿Se puede quitar un manager? Propuesta: sí (`managerAccountId: null`, sin recálculo).
- P2. Miga raíz en la página de review y de persona desde Insights: propuesta `Insights` > nombre de la review.
- P3. Error al elegir a la propia persona: propuesta `A person can't be their own manager.` ¿Avisar del recálculo? Propuesta: `Peers were reassigned because the manager was one of them.`; sin aprobación, no se muestra nada.
- P4. `Anonymity` no dice que el manager vea resultados. Propuesta (no aplicar): `Managers see the results of the people who report to them, with the same rules.`
- P5. HR admin que además es manager: ve el bloque y, al abrir, su alcance de HR (todo). Propuesta: aceptarlo.
- P6. Búsqueda sin resultados: `AsyncSelect` muestra su texto por defecto (`No options`). ¿Vale?
