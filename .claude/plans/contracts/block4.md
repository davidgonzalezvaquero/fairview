# Block 4 contract: FV-9 (cross-period Insights)

Types: `shared/types/crossPeriod.ts`. Ports: `insight/domain/{entities,ports}.ts` (`PeriodSlice`, `ParticipantListReader`). Authorized by the user before closing FV-0…FV-7 (SLICES says otherwise). No wireframe or PNG. No DDL or changes to `manifest.yml`. Items marked (Qn) are provisional.

## Rules

- Only `CLOSED` reviews. One review = one period. No number combines answers from several reviews.
- HR admin: everything. Manager: in each review, only participants whose `managerAccountId` = actor (`resolveInsightScope(viewer, participants)`; its `FORBIDDEN` on a review only discards that review). A non-HR user with nobody in their charge in any closed review = `FORBIDDEN`, whether or not there are reviews. HR with no reviews = empty view.
- Order: `periodTo`, `periodFrom`, `closedAt`, `id`. Scope and team first (reviews with nobody are dropped), then the range. `LAST_3_REVIEWS` = the last 3; `LAST_2_YEARS` = `periodTo` >= today (UTC) minus 2 years (Q4). `reviews` comes out from oldest to most recent.
- Team = the **reviewee's** `teamId` in that review. Options: teams with a visible name in the scope in any closed review (they do not depend on the range). Unknown = `VALIDATION_ERROR`. A team without a name: no option or row, but it counts in `All teams`. `TeamNameReader` only gives teams the actor belongs to (`atlassianUserInTeams`, 25), and if it fails it returns empty (no options or rows) (Q14).
- Formulas (D-15, with `calculateScores` and `groupAnswersByPerson(data)`) per review and selection (Q1); gap per person = difference of their already-rounded averages, as in `aggregateReview`:
  - `peerAverage`, competency and team cell: average of the peer answers of the eligible people (3/3), 1 decimal. Band as in D-15.
  - Evidence: % of peer answers from eligible people with evidence. Gap: average of the per-person gaps. Completion: submitted / expected.
- Thresholds: a selection with < 3 people = everything `null` in that review; peer metrics require >= 3 eligible people (cell, competency, team and review); gap requires >= 3 eligible people with a self-review (Q3).
- KPI = value of the most recent review shown; `change` = that value minus that of the previous one shown, subtracting already-rounded values (Q2). `direction` = sign of the current gap.
- Competencies: joined by name without extra spaces and case-insensitively; label from the most recent review; absent = `null` (Q5). Rows by name; teams by name, never by value. With a filter, only that row.

## Themes (Q6, Q7, Q8)

- Own resolver. Recalculated on every visit, not persisted (D-16). Only the **two** most recent reviews shown: bounded latency and a single LLM call.
- One `DetectThemes` call with comments from both (`listPeerComments`), so the titles are comparable. Opaque refs `c1…`, assigned alternating between the two reviews (the order does not reveal the period); the LLM does not know which period each belongs to and does not decide the trend.
- Quota of 100 comments per review (`detectThemes` cuts at 200 and would leave the last one out), distributed round-robin among reviewees, deterministically.
- Redaction: names of **all** participants of the two reviews; if one is missing, error without calling the LLM.
- `hidden` if there are not two reviews or either has comments about < 3 people.
- A theme appears only if in at least one of the two reviews it touches >= 3 reviewees (the union does not count).
- Weight = comments of the theme / comments submitted in that review. `UP` if it rises >= 10 points, `DOWN` if it falls >= 10, otherwise `STABLE`. Order: recent weight desc, title. Weights and counts are not sent.

## Anonymity and attribution by difference

- Authors: no people, `personKey`, assignment ids or counts. Nothing is grouped by reviewer (the calibration leak came from grouping scores **given**; here there are only scores **received**).
- Between ranges: each figure belongs to one review; changing the range only changes columns and which two reviews the KPIs compare. There are no combined averages to subtract.
- Between reads: in `CLOSED`, answers (only Open), participants and questions (only Draft) do not change; there is no reopening. Caveat: `saveAnswer`/`submitAssignment` check Open before writing, so a request in flight at closing can write seconds later (Q15). Names of people and teams are read on the fly (labels only).
- Team filter (`All teams` minus visible teams): it can isolate the average of a team hidden for having < 3 eligible people. Non-eligible people enter no peer figure (average, evidence, gap), so the rest are eligible people that HR (and the manager for theirs) already sees one by one in the table and `View answers`. No complementary suppression, as in block3.
- Completion counts everyone, including non-eligible people: subtracting could approximate that of a hidden team (only percentages are sent). No relevant risk: it counts evaluations **received**, without an author, and whoever can subtract already sees per person `Self` and the peer reviews submitted (0 to 3) in FV-5.
- Competencies: eligibility is per person; subtracting competencies reveals no more than `View answers` per question.
- Between reviews: the change in a team's average can reflect who joins or leaves; it informs about a **reviewee** already visible per review, not about an author.
- Themes: two selections can give different themes (also by LLM chance); without counts there is no subtraction. The trend can hint that in the other review the theme was scarce, without saying about whom.
- Accepted limit: a team average of 5.0 or 1.0 says that all answers received were 5 or 1; this is already visible per person in `View answers`. If that detail is removed, complementary suppression must be added here (Q9).
- Resolvers: `assertNoPeerAuthorLeak(result.value)`; logs without names, comments, titles or person ids.

## Signatures (`insight/domain/services/`)

```ts
// selectCrossPeriodReviews.ts (pure; receives CLOSED reviews already filtered by scope and team)
(reviews: readonly Review[], range: CrossPeriodRange, now: IsoDateTime) => readonly Review[];
// loadCrossPeriodContext.ts (permission, scope, team, range; loads data and questions)
interface CrossPeriodDependencies { reviews: InsightReviewRepository; participants: ParticipantListReader;
  data: InsightDataReader; teams: TeamNameReader; clock: Clock }
type CrossPeriodInput = CrossPeriodFilter & { viewer: InsightViewer };
(input: CrossPeriodInput, deps: CrossPeriodDependencies, options?: { latest: number }) => Promise<Result<{
  slices: readonly PeriodSlice[]; teams: readonly FilterOptionView[]; teamNames: ReadonlyMap<string, string> }>>;
// aggregateAcrossReviews.ts (pure; `slices` from oldest to most recent)
(input: { slices; teamNames; teamId?: string })
  => Pick<CrossPeriodInsightsView, 'reviews' | 'kpis' | 'competencies' | 'evidenceByReview' | 'teams'>;
// getCrossPeriodInsights.ts
(input: CrossPeriodInput, deps: CrossPeriodDependencies) => Promise<Result<CrossPeriodInsightsView>>;
// classifyThemeTrends.ts (pure; `sent` = comments submitted per reviewId)
(input: { drafts: readonly ThemeDraft[]; refs: ReadonlyMap<string, { reviewId: string; revieweeId: string }>;
  previousId: string; latestId: string; sent: ReadonlyMap<string, number> }) => readonly CrossPeriodThemeView[];
// getCrossPeriodThemes.ts (uses `latest: 2`)
(input: CrossPeriodInput, deps: CrossPeriodDependencies & { names: ParticipantNameReader; detect: DetectThemes })
  => Promise<Result<CrossPeriodThemesView>>;
```

Frontend (`ports/CrossPeriodInsightsApi.ts`): `interface CrossPeriodInsightsApi` with `getCrossPeriodInsights(r: GetCrossPeriodInsightsRequest): Promise<Result<GetCrossPeriodInsightsResponse>>` and `getCrossPeriodThemes(r: GetCrossPeriodThemesRequest): Promise<Result<GetCrossPeriodThemesResponse>>`. Page: `CrossPeriodInsightsPage(props: { api: CrossPeriodInsightsApi })`.

## Tasks (W15 D and U in parallel; W16 afterwards). Backend relative to `src/`, frontend to `static/frontend/src/`

| Task | Files it owns | Validates |
|---|---|---|
| W15 D | `insight/domain/services/{selectCrossPeriodReviews,loadCrossPeriodContext,aggregateAcrossReviews,getCrossPeriodInsights,classifyThemeTrends,getCrossPeriodThemes}.ts`, `…/__tests__/crossPeriod*.test.ts`, `…/__fixtures__/crossPeriodFakes.ts`. To avoid duplicating rules: export `cellOf` (`buildThemesAndHeatmap.ts`) and `directionOf` (`aggregateReview.ts`) and extract the average of gaps from there into `calculateScores.ts` | `npx jest src/insight/domain` |
| W15 U | `ports/CrossPeriodInsightsApi.ts`, `pages/CrossPeriodInsightsPage.tsx`, `features/crossPeriod/**` (imports without editing `features/insights/components`) | frontend eslint + typecheck |
| W16 R | `insight/resolvers/{getCrossPeriodInsights,getCrossPeriodThemes,crossPeriodDependencies}.ts`, `insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts`, `app/resolvers.ts` | `npm test`, `forge lint` |
| W16 C | `adapters/forgeBridgeCrossPeriodApi.ts`, `app/{dependencies.ts,SectionContent.tsx,App.tsx}` | `npm run validate` |

- Dependencies (`crossPeriodDependencies.ts`, without editing `dependencies.ts` or creating an adapter): `reviews`, `data`, `teams`, `names` from `insightReadDependencies`; `detect`; `clock` from `closeDependencies`; `participants: sqlParticipantRepository` (already satisfies `ParticipantListReader`).
- Resolvers: `functionKey` = name, `guardInsightViewer` (includes migrations), `parsePayload(payload, ['range'], ['teamId'])` and check `range` against the two values; `logRejection`; `try/catch` with `logError`.
- `App.tsx`: remove the exception that prevents opening on `insights` (Q11). `SectionContent`: `insights` mounts the page.
- UI: ADS components and tokens, tables (no chart library), `cssMap` in the same `.tsx`, components <= 100 lines; it calculates nothing. Default range `LAST_3_REVIEWS`. Themes: spinner with no text while loading; error or `hidden`, block hidden (as in block3).

## UI texts (all provisional, Q10)

`Insights`; `Comparison across closed reviews`; `Last 3 reviews`, `Last 2 years`, `All teams`; KPIs `Average peer rating`, `Ratings with evidence`, `Completion`, `Self vs peers gap`; `vs. previous review`; `Peer rating by competency`; `Ratings with evidence by review`; `Teams over time`; `Themes over time`, `by Rovo`, `Rising`, `Stable`, `Declining`; no data `—`; no reviews `No closed reviews yet`; `Aggregated data only. Groups under 3 people are hidden. No rankings.` (this one is from PNG 04). Table headers confirmed on 2026-11-30: `Competency`, `Team`, `Review`, `Period`.

## Required tests

Only `CLOSED`; both ranges and the 2-year limit; team before range; selection and eligible people with 2 and 3 (cell, competency, team, KPI, gap); non-eligible people outside every figure; change with one review, with two and with `null`; competency absent or with different capitalization; team without a name; manager limited in each review and participant `FORBIDDEN`; `findPeerAuthorLeak` and no accountId, name or `personKey` in responses or logs; comment quota and distribution; incomplete names without an LLM call; theme with 2 reviewees per review left out; three trends and the 10-point edges; invalid `range`.

## Resolved (2026-11-30, D-18): the user accepted all fifteen proposals

| # | Question | Proposal |
|---|---|---|
| Q1 | Formulas for average rating, evidence, completion and gap | Those of D-15, per review; average over answers, not over people |
| Q2 | "Previous period" and what the KPI shows | Latest review shown versus the immediately preceding one; absolute difference (points in %) |
| Q3 | Does the gap require 3 gaps? (the review does not today) | Yes; it can show `—` here and a value in the review |
| Q4 | "Last 2 years"; overlapping periods or intermediate reviews (`check-in`) | By `periodTo`; each closed review is a period |
| Q5 | Competencies renamed between reviews | Join by name; no equivalences |
| Q6 | Source of historical themes | Recalculate on every visit (D-16), no new table |
| Q7 | Themes "over time": the whole range or the last two? | The last two (25 s limit) |
| Q8 | Trend threshold | ±10 points of relative weight |
| Q9 | Accept subtraction per team and extreme averages without extra suppression? | Yes, as long as `View answers` exists |
| Q10 | English texts | Those above |
| Q11 | Does the app open on `Insights` again? | Yes |
| Q12 | Manager without a resolver (D-04): not testable on the site | Backend and tests only, as in FV-5 |
| Q13 | Record this in `docs/DECISIONS.md` (TODO(FV-9) in the types) | As D-18 (the architect does not edit that file) |
| Q14 | An HR user who does not belong to a team does not see its name: no row or option | Accept, as in FV-5; in the demo, HR is a member of the teams |
| Q15 | Write in flight at closing (already exists since FV-5) | Accept in the MVP; do not touch `answer` in this slice |
