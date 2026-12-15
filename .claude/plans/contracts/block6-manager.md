# Block 6 contract: manager chosen by hand (F3, D-04)

Approved by the user on 2026-12-01 (design and texts `Select a manager`, `—`, `Reviews with your team`, `Review`, `Period`, `Status`, `Your manager never reviews you as a peer.`). Any other text: see "Open questions". `saveReviewWithPeople.ts` and `listTeams.ts` have uncommitted formatting changes unrelated to this task: edit on top of them, without reverting them.

**Why `accountId` travels in `searchUsers`/`setManager`:** it is the id of a manager candidate (not a peer author, D-03), the same one Jira already shows the HR admin in its picker; it lives only in that pair of calls and no other DTO (not even `ReviewPersonView`) carries it. The `guard.mjs` hook will ask for confirmation on those files: this is expected.

## Types (`src/shared/types`, written by the backend first; the frontend depends only on this)

```ts
// domain.ts: ReviewPersonView gains one field; nothing else changes.
readonly personKey?: string; // Draft only. Same value as sha256PersonKeyProvider.keyFor(reviewId, accountId).
// managerName remains the manager's name or absent.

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
  readonly managerAccountId: string | null; // null = remove manager (P1)
}
export interface SetManagerResponse { readonly review: ReviewDetailView; readonly recalculated: boolean }
export type ListTeamReviewsRequest = EmptyRequest;
export type ListTeamReviewsResponse = readonly TeamReviewView[];
```

## Resolvers

| `functionKey` | Permission (backend) | Errors |
|---|---|---|
| `searchUsers` | `guardHrAdmin` | `FORBIDDEN`; `VALIDATION_ERROR` if `query` is not a string; `INTERNAL_ERROR` if Jira fails |
| `setManager` | `guardHrAdmin`; review `DRAFT` | `NOT_FOUND` (unknown review or `personKey`); `VALIDATION_ERROR` (not Draft; manager = the person themselves; nonexistent or inactive user); `INTERNAL_ERROR` (TWG signals fail: nothing is written) |
| `listTeamReviews` | `guardInsightViewer`; only `OPEN`/`CLOSED` reviews with some participant whose `manager_account_id` = actor (also for HR admin) | `INTERNAL_ERROR` |

- `searchUsers`: with text, `GET /rest/api/3/user/search?query=…&maxResults=20` with `asUser()`; Jira's order. *(Changed on 2026-12-02, see D-04 in `docs/DECISIONS.md`.)* With an empty `query.trim()` → `UserSearch.listUsers()`: `GET /rest/api/3/users/search?startAt=…&maxResults=100` with `asUser()`, up to 100 people and at most 5 pages, sorted by name. In both cases, only `accountType === 'atlassian'` and `active`.
- `setManager`: resolves the person by `personKey` among the participants; validates the manager with `UserNameReader` (must have a name). Saves `manager_account_id`. **Recalculation:** only if the chosen manager is today an active (not removed) peer of that person → `assignPeers` for the whole review with the updated participants (managers excluded), written the same way as in `saveReviewWithPeople` (clear, participants, non-SELF, SELF last). Otherwise it does not touch assignments. Returns `buildDetail` and `recalculated`.
- All: `Result<T>`, no exceptions, `logError` without person ids; `assertNoPeerAuthorLeak` in `listTeamReviews`. Register in `src/app/resolvers.ts`. No changes to `manifest.yml` (`read:jira-user` is already there).

## Backend (`domain-impl`): owns `src/**`

- `src/shared/types/{domain,api}.ts`, first; `ui-impl` starts afterwards.
- `src/participant/domain/ports.ts`: `UserSearch.searchUsers(query)` and `UserSearch.listUsers()`, both `Promise<readonly { accountId: string; displayName: string }[]>`; `ParticipantRepository.setManager(reviewId, accountId, managerAccountId?)`.
- `src/participant/infrastructure/{jiraUserSearch.ts, sqlParticipantRepository.ts}`, `src/participant/domain/services/searchUsers.ts`, `src/participant/resolvers/searchUsers.ts`.
- `src/review/domain/services/setParticipantManager.ts` (+ optional helper `replaceReviewAssignments.ts`, shared with `saveReviewWithPeople.ts`), `src/review/resolvers/setManager.ts`, `src/review/infrastructure/dependencies.ts`.
- `saveReviewWithPeople.ts`: stops using `directory.listManagers`; with `input.id` it keeps the saved `managerAccountId` of each member who stays in the review and passes it to `assignPeers`.
- `sqlReviewPeopleRepository.ts`: manager name with `UserNameReader.listDisplayNames(managerIds)` (no name → absent, not an error). `reviewViewBuilder.ts`: `personKey` only in Draft.
- `src/insight/domain/services/listTeamReviews.ts`; `InsightReviewRepository.listReviewsManagedBy(accountId)` (SQL with `JOIN participants`, `DISTINCT`, `OPEN`/`CLOSED`, same order as `listReviews`); `src/insight/resolvers/listTeamReviews.ts`.
- `loadInsightContext.ts`: non-HR + `DRAFT` review → `FORBIDDEN` (today it passes the scope and answers `VALIDATION_ERROR`, which reveals that it exists).
- `sqlParticipantRoleRepository.ts`: `MANAGER` only if they manage someone in a non-`DRAFT` review (JOIN `reviews`); otherwise a Draft would show `Insights` in the menu.

**Tests (AGENTS.md §7):** `setParticipantManager`: the person themselves → error; not Draft → error; manager who is not a peer → no recalculation, assignments intact; active peer manager → full recalculation and they are not a peer of that person; a removed peer does not count; signal failure → nothing written. `saveReviewWithPeople`: re-saving keeps manual managers; new member without a manager; the recalculation excludes the manager. `assignPeers`: a manager is never a peer (check the existing one). Permissions: `searchUsers`/`setManager` reject non-HR users; `getReview`/`removePeer`/`launchReview`/`closeReview` still reject the manager; the `MANAGER` role ignores Drafts. `listTeamReviews`: no Drafts, no other people's reviews, no `accountId`. Manager in `getInsights`/`getPersonAnswers`/`getReviewThemes`: only their reports, `calibration` absent, someone else's person → `NOT_FOUND`, Draft → `FORBIDDEN`. `ReviewPersonView` never carries `accountId` or the manager's id.

## Frontend (`ui-impl`): owns `static/frontend/**` and the D-11 row of `docs/DECISIONS.md`

- `ports/FairviewApi.ts` + `adapters/forgeBridgeFairviewApi.ts`: `searchUsers`, `setManager`. `ports/InsightsApi.ts` + `adapters/forgeBridgeInsightsApi.ts`: `listTeamReviews`.
- `PeopleTab.tsx`, in Draft: `Manager` column = `AsyncSelect` from `@atlaskit/select` (like `HrGroupForm`), placeholder `Select a manager`, value `managerName`, `isClearable` only if P1 is approved. Outside Draft: `managerName ?? '—'`. Row key: `personKey ?? displayName`. Wire it in `ReviewDetail.tsx` / `useReviewDetail.ts` (the view is replaced by `response.review`).
- Routes `/insights/reviews/<id>` and `/insights/reviews/<id>/people/<personKey>`. `types/personRoute.ts`: `PersonRoute.base: 'reviews' | 'insights'`, parses both patterns. `types/reviewRoute.ts`: `parseTeamReviewId`, `toTeamReviewPath`. `usePersonRoute.ts` receives the `menu`: `base 'reviews'` requires `reviews`, `base 'insights'` requires `insights`; back navigation goes to the route of its base. `App.tsx`, `SectionContent.tsx`: pass `teamReviewId`.
- `CrossPeriodInsightsPage.tsx`: above the current content, a `Reviews with your team` block with a `DataTable` `Review` (`TextLink`), `Period` (`formatPeriod`), `Status` (`StatusLozenge`); only if the list is not empty (no empty-state text).
- `pages/TeamReviewInsightsPage.tsx` (new): header with name and status (from `getInsights`) + `InsightsTab`; no tabs and no Share/Launch/Close/Edit. Check that nothing under `InsightsTab` calls HR-only resolvers.
- `PersonAnswers.tsx`: with `base 'insights'`, the root breadcrumb leads to `/insights` (text: P2).
- `reviewRulesTopics.ts`: `Your manager never reviews you as a peer.` as the third rule of `Who reviews whom`. D-11: row "A manager never reviews as a peer | The manager choice (D-04) or `assignPeers`" and remove "the manager exclusion" from the final note.
- `Anonymity` is still true; the user approved (P4) adding at the end `Managers see the results of the people who report to them, with the same rules.` Apply it and reflect it in the D-11 table.
- `PeopleTab`: `isClearable` active (P1). Error message and recalculation notice: see "Resolved".

## Manual verification in david-dev (after `forge deploy`, with confirmation)

1. HR admin, Draft → People: choose a manager in `Select a manager`; reload: it persists. Re-save in the wizard: it persists.
2. Manager = an assigned peer of that person: they leave their peers and the assignment is recalculated. Manager not a peer: the peers do not change.
3. Manager = the person themselves: error. Non-HR user: `searchUsers`/`setManager` → `FORBIDDEN`.
4. Launch. As the manager: `Insights` menu, `Reviews with your team` block without Drafts; on opening, only their reports, no calibration or tabs; `View answers` at `/insights/reviews/.../people/...` and back navigation.
5. Manager only in a Draft: no `Insights`. `/reviews/<id>` as a manager: does not open the detail.
6. DevTools: no response except `searchUsers` contains `accountId`.

## Resolved (user, 2026-12-01: "me valen", all proposals accepted)

P1 yes, remove manager (`managerAccountId: null`, no recalculation). P2 breadcrumb `Insights` > review name. P3 error `A person can't be their own manager.` and notice after recalculating `Peers were reassigned because the manager was one of them.` (the backend flags it with `recalculated: true`; the frontend draws it). P4 apply the `Anonymity` sentence. P5 accepted. P6 `No options` by default. Additional texts: none; if another is needed, do not invent it: ask whoever launched you.

## Open questions (historical, already resolved above)

- P1. Can a manager be removed? Proposal: yes (`managerAccountId: null`, no recalculation).
- P2. Root breadcrumb on the review and person page from Insights: proposal `Insights` > review name.
- P3. Error when choosing the person themselves: proposal `A person can't be their own manager.` Warn about the recalculation? Proposal: `Peers were reassigned because the manager was one of them.`; without approval, nothing is shown.
- P4. `Anonymity` does not say that the manager sees results. Proposal (do not apply): `Managers see the results of the people who report to them, with the same rules.`
- P5. An HR admin who is also a manager: sees the block and, on opening, their HR scope (everything). Proposal: accept it.
- P6. Search with no results: `AsyncSelect` shows its default text (`No options`). OK?
