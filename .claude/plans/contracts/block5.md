# Block 5 contract: FV-8 (My results and the per-person answers page)

Types: `@shared/types` (`shared/types/myResults.ts`, already written; do not change it). `PersonAnswersView` does not change. Authorized by the user before closing FV-0…FV-7 (2026-11-30). Definition: Confluence 3964929, "Answers of one person" (Respuestas de una persona), "My reviews" and "My results".

## Decided (2026-11-30)

- `Evidence items` = the self-review items + the peers' items (the latter only with 3 of 3). It is a single number; peer items are never loaded (D-03).
- `Evidence` column of the table = % of peer answers with evidence (D-15).
- The answers page has a real URL (`view.createHistory`) and replaces the panel (D-05).
- Provisional texts: `Back to My reviews`; KPIs `Self-rating`, `Peers average`, `Evidence items`; bar section `Self vs Peers`; without 3 of 3, `—` and `Peer scores show once 3 peers answer.`; with no closed reviews the `My results` section is not drawn; errors `Unable to load your results`.
- Arrows on the person page: the table's order and filters.
- The summary's `Context` is not sent in My results (it arrives empty); HR still sees it. It comes from project signals that include peers' notes.

## Backend (domain-impl)

| `functionKey` | Permission | Signature |
|---|---|---|
| `getMyResults` | any user (`answer/resolvers/guardReviewer`) | `<GetMyResultsRequest, Result<GetMyResultsResponse>>` |
| `getMyResultDetail` | same | `<GetMyResultDetailRequest, Result<GetMyResultDetailResponse>>` |

- Use cases in `insight/domain/services/{getMyResults,getMyResultDetail}.ts`, with `actorAccountId` from the context. Reuse `groupAnswersByPerson`, `calculateScores`.
- Only `CLOSED` reviews in which the actor is a participant. Nonexistent, not closed or someone else's: the same `NOT_FOUND`.
- Rows by `periodTo` descending (ties broken by name).
- Summary: `summaries.findSummary` only if eligible 3/3; map field by field (no `accountId`).
- New port in `InsightDataReader`: `countPeerEvidenceItems(reviewId, revieweeId): Promise<number>`; SQL that only counts (PEER assignments, `SUBMITTED`, not removed), one query per statement. Called only if eligible. Self: `listSelfEvidence(...).length`, only with the self-review submitted.
- Before responding, `assertNoPeerAuthorLeak`; `Result<T>`, no exceptions, `console.error`/`logError` without person ids. Register in `app/resolvers.ts`.
- No change to `manifest.yml`.

Owns: `src/insight/**`, `src/app/resolvers.ts`.

## Frontend (ui-impl)

- `ports/MyResultsApi.ts`, `adapters/forgeBridgeMyResultsApi.ts`, injected in `app/dependencies.ts`.
- `features/myReviews/**`: table in `My reviews` below the cards (`Review`, `Self`, `Peers avg`, `Evidence`, `View` button; PNG `docs/wireframes/06-my-reviews.png`) and detail: review name, `Back to My reviews`, 3 KPIs, Self vs Peers bars per question (self amber, peers teal, with the value as text), `SummaryByRovo` if it arrives. No individual answers. The detail is internal state, no URL.
- Answers page (PNG 05): breadcrumb `Reviews / <review> / Answers`, avatar and name, `Back to insights`, previous/next arrows with `N of M`, KPIs, questions and `Summary by Rovo`. Do not copy from the PNG the color per score or the peers' evidence links (D-03). Reuses `features/insights/answers/**`.
- Order, `N of M` and review name: `getInsights({ reviewId, teamId, projectKey })` (`people`, `reviewName`). The frontend does not sort. First/last: arrow disabled.
- Navigation: `ports/NavigationPort.ts` + adapter with `view.createHistory()` from `@forge/bridge`, with in-memory history if it fails (local vite). Route `/reviews/<reviewId>/people/<personKey>?team=<teamId>&project=<projectKey>`; nothing else in the URL. Loading or reloading that route opens the Reviews section (only if the backend menu includes it) on that page; the browser Back and `Back to insights` return to the detail on the Insights tab, keeping filters and returning focus to the row. Choosing an item in the side menu goes back to `/`.
- Components <= ~100 lines, `cssMap` in the same `.tsx`, ADS tokens, no inline styles, accessible.

Owns: `static/frontend/src/**`.

## Required tests (backend)

- Only your own: someone else's actor, an `OPEN` review and a nonexistent one give the same `NOT_FOUND`.
- 0, 2 and 3 of 3 peers: without 3, nothing peer-related (average, %, average per question, summary, items) and `countPeerEvidenceItems` is not called.
- The response contains no `accountId`, `assignmentId`, `answerId`, `Peer` labels, comments or evidence URLs.
- `Evidence items` adds self and peers; an unsubmitted self-review does not count.
