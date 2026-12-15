# Block 06 "Insights of one review" and "General Insights" (contract plan)

Source: Confluence "Propuestas de mejora" (improvement proposals) block 06 (and 10 for colors). The user's decisions of 2026-12-04 are included.
Scope: the Insights tab of a review (Draft / Open / Closed) and the cross-period Insights page.
Rules that do not change: calculations in the backend; no accountId/personKey of peers (D-03); minimums of 3; resolvers without exceptions; no `any`; cssMap in the same .tsx; UI in English.

## 0. Phase 0 (you do it before launching the agents)

No agent touches these files.

1. `src/shared/types/insights.ts` and `src/shared/types/crossPeriod.ts`: changes from section 1.
2. `src/insight/domain/entities.ts`: re-export the new types (`RelativeHeatBand`, `RelativeHeatCellView`, `CompetencyPairView`, `HiddenPeopleView`) and add to `PeriodSlice` the field `readonly scopePersonIds: readonly string[]` (accountIds in the viewer's scope BEFORE the team filter; backend only).
3. `static/frontend/package.json` (+ lock): `recharts`, `@atlaskit/empty-state`, and `@atlaskit/visually-hidden` if the ADS MCP confirms it. Install only in `static/frontend`.
4. `docs/DECISIONS.md`: a note dated 2026-12-04 that (a) replaces D-13's signal rule and D-15's bands for the heatmap with the relative scheme of section 2; (b) keeps `LOW_EVIDENCE` (see OPEN QUESTION 1); (c) records that `Review rules` (D-11) states nothing that changes (the minimums of 3 stay).
5. Commit `static/frontend/src/assets/fairview-empty-review.svg` (it is untracked in git).
Until the agents finish, `typecheck` will be red: the fields `ProjectRowView.overall/cells` and `TeamTrendRowView.cells` change type on purpose. The old `HeatBand` and `HeatCellView` are deleted at the end (phase 3).

## 1. DTO changes (exact)

### `src/shared/types/insights.ts`

```ts
/** Delta of a cell against the review average of the same competency (block 06). */
export type RelativeHeatBand = 'CLEARLY_LOWER' | 'SLIGHTLY_LOWER' | 'SIMILAR_OR_HIGHER';

export interface RelativeHeatCellView {
  /** Mean of the group (project or team), one decimal. */
  readonly value: number;
  /** value minus the review (or period) mean of the same column, one decimal. */
  readonly delta: number;
  readonly band: RelativeHeatBand;
}

export interface HiddenPeopleView {
  /** Selected users whose peer data is hidden (peersHidden). Always >= 1 when present. */
  readonly count: number;
  /** `1 user hidden: fewer than 3 peer answers` / `N users hidden: fewer than 3 peer answers`. */
  readonly text: string;
}

export interface CompetencyPairView {
  readonly questionId: string;
  /** Current question title, same as HeatmapColumnView.title. */
  readonly title: string;
  /** Mean of submitted self answers of the selection. Null if none. */
  readonly selfAverage: number | null;
  /** Null when fewer than 3 selected users have visible peer data. */
  readonly peersAverage: number | null;
}
```

Changes to existing types:
- `GapKpiView`: add `readonly reading: string | null;` (a sentence with the number, e.g. `Peers rate 1.2 points lower than self-reviews`; null if `value` is null).
- `RatingDistributionView`: no changes. New field in `ReviewInsightsView`: `readonly hiddenPeople?: HiddenPeopleView;` (present if `!aggregatesHidden` and count >= 1; the distribution may be missing and the note remain).
- `ReviewInsightsView`: add `readonly competencies?: readonly CompetencyPairView[];` (present if `!aggregatesHidden`; question order).
- `HeatmapColumnView`: add `readonly reviewAverage: number | null;` (the review's average in that competency; null if < 3 eligible users in scope).
- `ProjectHeatmapView`: add `readonly reviewAverage: number | null;` (the review's Overall).
- `ProjectRowView`: `overall: RelativeHeatCellView | null; cells: readonly (RelativeHeatCellView | null)[];` (signal unchanged in shape).
- `ContextSignalKind` and `ContextSignalView`: no change.
- Phase 3: delete `HeatBand` and `HeatCellView` if nothing uses them.

### `src/shared/types/crossPeriod.ts`

- `TeamTrendRowView.cells: readonly (RelativeHeatCellView | null)[]` (import from `./insights`; remove `HeatCellView`).
- `CrossPeriodInsightsView`: add `readonly notEnoughReviews: boolean;` (true if there are fewer than 2 closed reviews with answers in the viewer's scope, counted BEFORE the range; with true, `reviews`, `competencies`, `evidenceByReview` and `teams` are empty and there are no `kpis`).
- `PeriodKpiView`, `CrossPeriodThemeView`, `ThemeTrend`: no changes (the UP/STABLE/DOWN trend already exists in `classifyThemeTrends`).

No new DTO with accountId, personKey, assignmentId or authors. The new counts (hiddenPeople.count) can already be deduced from `peersHidden` per row, which today travels in `people`.

## 2. Calculation rules

All in `src/insight/domain/services/`. A single place for the bands: `relativeHeat.ts`.

R1. Rounding: averages to one decimal with `averageOf`; delta with `differenceOf` (whole tenths, no floating-point noise). The band is decided on the already-rounded delta, so that what is shown and the band do not disagree.
R2. Bands on the rounded delta (tenths): `<= -0.5` CLEARLY_LOWER; `> -0.5 and <= -0.2` SLIGHTLY_LOWER; `> -0.2` SIMILAR_OR_HIGHER. (Closed partition: -0.5 is Clearly, -0.2 is Slightly.)
R3. Reference per competency (review): average of all peer answers of users with peerEligible in the viewer's SCOPE (HR: the whole review; manager: their reports), without applying the team/project filters. It is null if there are fewer than 3 eligible users; then all cells are null. Overall uses the global average of those same answers. The scope is used and not simply "the whole review" so as not to leak data from outside the manager's scope.
R4. Project cell: the minimum of 3 members in the row and 3 eligible members to have cells and signal is kept (D-03, as today). Cell = average of the peer answers of the project's eligible people on that question; delta = cell - column reference. Overall likewise.
R5. Signal: `POSSIBLE_CONTEXT_ISSUE` only if `overall.band === 'CLEARLY_LOWER'`. It replaces the rule "more than half with average < 3". `LOW_EVIDENCE` is kept with the current formula (fewer than 50% of answers with evidence, `evidencePercentage`) and only appears if there is no context; otherwise `NONE`. See OPEN QUESTION 1.
R6. `generatePersonSummary` uses `buildHeatmap` with the user's projects: it must receive the reference of the WHOLE review (complete `data`). This way the summary's `Context` follows the new criterion. The prompt and D-19 do not change.
R7. Team map (cross-period): per review (column), team cell = peer average of the team's eligible users (minimum 3 eligible, as today) minus the peer average of ALL eligible people in the scope of that review (`scopePersonIds`, no team filter; minimum 3). "Period average" = that of that review; reviews are never mixed (D-18).
R8. Gap KPI sentence: `value` is self minus peers. SELF_HIGHER: `Peers rate {abs} points lower than self-reviews` (abs to one decimal; `point` if abs = 1.0). PEERS_HIGHER and EQUAL: see OPEN QUESTION 2. Null if `value` is null. The other KPIs of the review carry no sentence (OPEN QUESTION 2).
R9. `hiddenPeople`: count = users of the selection with `peersHidden`; singular/plural text: `1 user hidden: fewer than 3 peer answers`, `N users hidden: fewer than 3 peer answers` (the plural is derived, OPEN QUESTION 2). Only if `!aggregatesHidden`.
R10. `competencies` (self vs peers): per question (question order, current title). `selfAverage` = average of the submitted SELF answers of the selection (there are >= 3 selected people); `peersAverage` = peer average of the eligible people of the selection, null if there are fewer than 3 eligible.
R11. Cross-period, "only closed reviews with answers": a review qualifies if it has at least one non-removed SUBMITTED assignment (a single query `IN (...) GROUP BY review_id`, no per-review query). It is applied BEFORE selecting the range (so "last 3" are 3 with answers). It is global per review, not per the viewer's scope (OPEN QUESTION 3).
R12. `notEnoughReviews` = eligible reviews (closed, with answers, with people in scope, team filter applied) < 2, before the range. With true, the backend returns empty views (see section 1).
R13. Theme trend: already exists (`classifyThemeTrends`, ±10 points, last two reviews). Not touched.
R14. Distribution, calibration, filters, completion/evidence KPIs and 3/3 thresholds: no changes.

## 3. Required domain tests (AGENTS.md section 7: one per new rule)

backend-review (`src/insight/domain/services/__tests__/`):
- `relativeHeat.test.ts` (new): boundaries -0.5 (CLEARLY), -0.49 and -0.2 (SLIGHTLY), -0.19 (SIMILAR), positive delta and 0; delta calculated on rounded values (e.g. 3.04 and 3.55); null reference => null cell.
- `heatmapThemesCalibration.test.ts` (modify): reference = scope without filters; cell and overall with delta; `POSSIBLE_CONTEXT_ISSUE` only with overall CLEARLY_LOWER (and it does not appear if only one competency is); `LOW_EVIDENCE` only without context; row with < 3 eligible => no cells or signal; reference with < 3 eligible => all null; a manager does not use data from outside their scope in the reference; the output contains no accountId.
- `insightViews.test.ts` (modify): gap `reading` (SELF_HIGHER, singular/plural, null without a value); `hiddenPeople` (0 => absent, 1, 2; absent with aggregatesHidden); `competencies` (self with hidden peers => peersAverage null, new titles after renaming); the view's JSON without `accountId`.
- Existing `generatePersonSummary` test (`closeAndSummaries.test.ts`): update the signals case to the relative criterion.

backend-cross:
- `crossPeriodInsights.test.ts` (modify): team cell relative to that review's average (not another's); reference without team filter; team with < 3 eligible => null; review with no submitted assignments excluded ("Test 2" case: it neither appears nor affects the completion `change`); `LAST_3_REVIEWS` is calculated after excluding empty ones; `notEnoughReviews` with 0, 1 and 2 reviews; with true there are no kpis or rows; the presence query is made only once for N reviews (a fake that counts calls).
- Infrastructure test of the new SQL reader (`infrastructure/__tests__/sqlSubmissionPresenceReader.test.ts`): one query with `IN` and `GROUP BY`, empty list without a query.

## 4. Literal UI texts (from the block; English)

Draft empty state (Atlaskit EmptyState, illustration `fairview-empty-review.svg` centered):
- Title: `Fair reviews start with real work`
- Text: `Launch this review and Fairview turns self-reviews, peer reviews and evidence from the Teamwork Graph into insights you can trust. No rankings, no guesswork.`
- Primary button: `Launch review` (the current `LaunchReviewButton`).

Open/Closed:
- `Ratings by user` (before `Ratings by person`; also the table's accessible `label` and the column header `Person` => `User`). Types and fields keep their names.
- `Projects and clients` (title unchanged).
- Gap KPI: the sentence that arrives in `selfPeersGap.reading`, e.g. `Peers rate 1.2 points lower than self-reviews`.
- Distribution: `hiddenPeople.text`, e.g. `1 user hidden: fewer than 3 peer answers`.
- Heatmap: bands `Clearly lower`, `Slightly lower`, `Similar or higher` (legend and cell tooltip); signal `Possible context issue` with tooltip `Everyone on this project scored lower. It may be a project problem, not a people problem.`
- Paired bars legend: `Self`, `Peers`.
- Themes: `Generated by Rovo · may contain mistakes` in the Rovo block (replaces the `by Rovo` Lozenge in this block, see OPEN QUESTION 5).
- Ratings by user: search and sorting by column; the text of the search field: OPEN QUESTION 4.

General Insights:
- Empty state: `Insights across reviews appear after your second closed review.` (when `notEnoughReviews`; replaces `No closed reviews yet`).
- Collapsible containers; theme trend arrows (UP/STABLE/DOWN) with accessible text.
- Titles of existing containers (`Peer rating by competency`, `Ratings with evidence by review`, `Themes over time`, teams): kept; the title of the team map is not in the block (OPEN QUESTION 4).

## 5. Common frontend rules

- Recharts only for new charts: paired Self/Peers bars, lines per competency, evidence % bars. The current distribution (`DistributionBar`) stays in CSS and only its hidden-people note changes.
- Colors: ADS tokens, never red or green in charts. Self `color.chart.orange.bold`, Peers `color.chart.teal.bold`, Rovo `color.chart.purple.bold` (there is already a precedent in `features/myReviews/components/RatingBar.tsx`). Heatmap: Clearly lower = strong teal, Slightly lower = soft teal, Similar or higher = neutral gray; the exact token names come from `ads_search_tokens`, they are not guessed. Recharts receives `token('...')` as a string in `fill`/`stroke` (`var(--ds-...)`); check in the browser that the SVG attribute resolves it; if not, apply it through `style` only inside the chart wrapper (OPEN QUESTION 6).
- Accessibility: each chart carries `role="img"` with `aria-label` and an equivalent table for screen readers only; in the heatmap color is never the only signal: the signed delta is printed and the band goes in text/tooltip.
- Open/closed state of each container remembered per container (OPEN QUESTION 7: where it is stored). Open by default.
- Components do not read storage directly: hook `useRememberedToggle`.
- No calculations: no averages, deltas, bands or plurals in the frontend; only the sign and decimals are formatted (`formatSigned`, already exists).
- Column sorting in Ratings by user: client-side sorting by the viewer's order, the default order remains the backend's alphabetical one; it does not alter the `View answers` paginator (OPEN QUESTION 8: tension with "No rankings").

## 6. File assignment per agent (none in two agents)

### backend-review (src/insight, single-review view)
Create:
- `src/insight/domain/services/relativeHeat.ts`: exports `bandOfDelta(delta: number): RelativeHeatBand`, `referenceAverageOf(answers: readonly InsightAnswer[]): number | null`, `relativeCellOf(answers: readonly InsightAnswer[], reference: number | null): RelativeHeatCellView | null`. First deliverable: backend-cross imports it.
- `src/insight/domain/services/buildCompetencyPairs.ts` (R10) and `buildGapReading.ts` (R8, R9 if you prefer to separate).
- `src/insight/domain/services/__tests__/relativeHeat.test.ts`
Modify:
- `src/insight/domain/services/buildThemesAndHeatmap.ts` (buildHeatmap with `reference: ReviewInsightData`, R3-R5; delete the old `cellOf` and `bandOf`; `buildThemes` intact)
- `src/insight/domain/services/aggregateReview.ts` (gap `reading`, `hiddenPeople`)
- `src/insight/domain/services/getInsights.ts` (passes `reference: data`, adds `competencies`)
- `src/insight/domain/services/generatePersonSummary.ts` (R6)
- `src/insight/domain/services/__tests__/heatmapThemesCalibration.test.ts`, `insightViews.test.ts`, `closeAndSummaries.test.ts`
- `src/insight/domain/services/__fixtures__/insightFakes.ts`
Resolvers: none changes (same `getInsights` route, same permission in `guardInsightViewer`).

### backend-cross (src/insight, cross-period)
Create:
- `src/insight/infrastructure/sqlSubmissionPresenceReader.ts` and `infrastructure/__tests__/sqlSubmissionPresenceReader.test.ts`
Modify:
- `src/insight/domain/ports.ts`: new port
  ```ts
  export interface SubmissionPresenceReader {
    /** Review ids with at least one non-removed SUBMITTED assignment. One query for all ids. */
    listReviewIdsWithSubmissions(reviewIds: readonly string[]): Promise<ReadonlySet<string>>;
  }
  ```
- `src/insight/domain/services/loadCrossPeriodContext.ts` (adds `presence: SubmissionPresenceReader` to `CrossPeriodDependencies`, R11, R12, `scopePersonIds` in each slice, `notEnoughReviews` in the context)
- `src/insight/domain/services/aggregateAcrossReviews.ts` (R7; stops importing `cellOf`)
- `src/insight/domain/services/getCrossPeriodInsights.ts` (propagates `notEnoughReviews`)
- `src/insight/domain/services/getCrossPeriodThemes.ts` (only if the new context requires it)
- `src/insight/resolvers/crossPeriodDependencies.ts` (wires the SQL reader)
- `src/insight/domain/services/__tests__/crossPeriodInsights.test.ts`, `crossPeriodThemes.test.ts`
- `src/insight/domain/services/__fixtures__/crossPeriodFakes.ts`
- `src/insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts` if the wiring breaks it

The only dependency between backends: backend-cross imports `relativeHeat.ts` from backend-review. Both can start with the signature above; if backend-cross finishes first, it waits for that file for the typecheck. `ports.ts` is touched only by backend-cross (the port is new and separate so that `insightFakes.ts` does not break).

### frontend-review (static/frontend/src: a review's tab)
Step 1, shared kit (deliver first; frontend-cross consumes it):
- `components/CollapsibleCard.tsx`: props `{ title: string; storageKey: string; aside?: ReactNode; defaultOpen?: boolean; children: ReactNode }`
- `hooks/useRememberedToggle.ts`: `(key: string, initial: boolean) => readonly [boolean, (open: boolean) => void]`
- `components/RelativeHeatCell.tsx`: props `{ cell: RelativeHeatCellView | null }` (prints the signed delta, band in tooltip and accessible text; styles with cssMap in the same file)
- `components/chartTokens.ts`: `chartColors = { self, peers, rovo, grid }` with `token(...)`
- `components/ChartLegend.tsx`: props `{ items: readonly { label: string; color: string }[] }`
Step 2, the tab:
- `features/insights/components/SectionCard.tsx` (optional prop `collapseKey`, additive: the cross-period components also use it unchanged)
- `InsightKpis.tsx`, `KpiCard.tsx` (reading sentence), `RatingsByPerson.tsx` (title, `User` header, search, order) + new `hooks/useRatingsTable.ts`, `PersonRatingRow.tsx` (only if needed), `RatingDistribution.tsx`, `DistributionBar.tsx` (hidden-people note), new `CompetencyPairsChart.tsx` (paired bars), `ProjectHeatmap.tsx`, `HeatCell.tsx` (removed; replaced by `RelativeHeatCell`), `ContextSignal.tsx` (tooltip), `RecurringThemes.tsx`, `ThemeRow.tsx` (tone icon and AI block), `InsightsContent.tsx`, `InsightsOverview.tsx` if needed, `utils/format.ts`
- `features/reviewDetail/components/DraftInsights.tsx` (empty state; it is the only `reviewDetail` file touched). Imports the SVG with `import illustration from '../../../assets/fairview-empty-review.svg'`; check `vite-env.d.ts`/image CSP (OPEN QUESTION 6).
It does not touch: `ReviewDetail.tsx`, `ReviewsPage.tsx`, or the rest of `features/reviewDetail/**`.

### frontend-cross (static/frontend/src: General Insights)
- `features/crossPeriod/components/CrossPeriodContent.tsx` (empty state by `notEnoughReviews`, collapsible containers with `CollapsibleCard`)
- `CompetencyTrend.tsx` (lines, Recharts), `EvidenceTrend.tsx` (bars), `TeamTrend.tsx` (uses `RelativeHeatCell`), `ThemesOverTime.tsx` and `TrendThemeRow.tsx` (arrows and AI style), `CrossPeriodKpis.tsx` (only if the completion change requires it)
- `features/crossPeriod/utils/format.ts`, `hooks/useCrossPeriodInsights.ts` (only if needed)
- `pages/CrossPeriodInsightsPage.tsx` (it belongs neither to the previous agent nor to `ReviewsPage.tsx`)
Consumes without modifying: `SectionCard`, `KpiCard`, `KpiRow`, `FilterSelect` from `features/insights/components`.

Cross-check for overlaps: each file appears in a single agent; those in `shared/types`, `entities.ts`, `package.json` and `docs/DECISIONS.md` belong to phase 0.

## 7. Order

1. Phase 0 (you). 2. In parallel: backend-review, backend-cross, frontend-review (step 1 first), frontend-cross (starts against the contract; typecheck when frontend-review delivers the kit). 3. Cleanup: delete `HeatBand`/`HeatCellView`, `npm run validate`, `forge lint`. 4. `reviewer` and `security` over the same diff. 5. Check in the browser against the PNGs in `docs/wireframes/` and block 06 (`typecheck` does not detect Recharts or colors).

## 8. Anonymity and permission risks

- No new resolver; the fields travel in `getInsights` and `getCrossPeriodInsights`, with the same `guardInsightViewer`/permissions. The role is still checked in the backend.
- Delta = group average minus reference average: both are aggregates of >= 3 users; the subtraction is already accepted (D-18). Edge case: if the group is the whole scope, delta = 0 and reveals nothing. The count of eligible users is not sent.
- The reference uses the viewer's scope, not the whole review: a manager receives no information about people outside their team.
- `hiddenPeople.count` and `notEnoughReviews` only count what can already be deduced from `peersHidden`/visible reviews.
- Cross-period: reviews are not mixed; there are no counts of people or comments per review.
- Non-leak test: serialize `ReviewInsightsView` and `CrossPeriodInsightsView` and check that they contain no accountId from the fixtures.
- Sorting and search in Ratings by user happen on the client over already-authorized rows; they add no data.

## 9. OPEN QUESTIONS (not resolved with the sources; nothing was invented)

1. `LOW_EVIDENCE`: the block and the decision of 2026-12-04 only redefine `POSSIBLE_CONTEXT_ISSUE`. Proposal: keep `LOW_EVIDENCE` as it is (D-13, fewer than 50% with evidence), without precedence over context. Alternative: withdraw it. Confirm.
2. Reading sentences: there is only one example (gap, `Peers rate 1.2 points lower than self-reviews`). Missing: PEERS_HIGHER/EQUAL variants (proposal `Peers rate {n} points higher than self-reviews` / `Peers rate the same as self-reviews`), singular `1.0 point`, plural `N users hidden: ...`, and a sentence for the other 3 KPIs (completion, evidence, peer reviews submitted). Confluence does not give them.
3. Reviews "with answers" in cross-period: proposal = at least one SUBMITTED assignment in the review (global, not per scope). If it should be per the viewer's scope, data from all closed reviews has to be loaded before the range (cost).
4. Texts not given by the block: Ratings by user search field, title of the team map, accessible texts of charts/arrows, heatmap legend beyond the band names. They must be requested or copied from the Definition.
5. "Rovo block with AI style": understood as that of Recurring themes and that of Themes over time; whether it should also affect `Summary by Rovo` on the answers page is left out of this batch. Confirm whether ADS offers an AI component (`ads_search_components`); it is not assumed.
6. Recharts + `var(--ds-...)` in SVG attributes, and whether Forge's CSP lets the SVG imported by Vite load (it may inline it as a data URI). Verify in the browser before accepting.
7. Persistence of the open/closed state: proposal `localStorage` per key inside the iframe (per browser, not per user nor synchronized). Alternative: a Forge SQL table per user (more work, another migration). Confirm.
8. "Sorting by column" in Ratings by user conflicts with the UI's own "No rankings". It is implemented at the block's request; the default order remains alphabetical and does not change the paginator.
9. The tooltip says "Everyone on this project scored lower", but the rule uses the Overall average (Clearly lower), not that everyone scores lower. Literal text from the block; the user decides whether it stays.
10. `Test 2 with 0%`: the drop in completion `change` depends on excluding the review without answers; it is covered with a test, there is no more data from Confluence.
