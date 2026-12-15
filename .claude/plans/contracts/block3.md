# Block 3 contract: FV-5 (closing and Insights) and FV-6b (summaries, themes, agent)

Types: `@shared/types` (`shared/types/insights.ts`, frozen before W10). Ports: `src/insight/domain/{entities,ports}.ts`, `src/rovo/domain/{entities,ports}.ts`. Decisions: D-02, D-03, D-04, D-05, D-08 (partial), D-12 and D-13 to D-17 (closed on 2026-11-30, later cross-checked against the Definition).

## Resolved (2026-11-30)

- **D-02:** the review closes once the day of `windowCloses` has passed, in UTC.
- **D-13:** project = Jira project with issues in the period, no client. If it does not work on December 15, the heatmap and the project filter are removed. The backend calculates the signal with a fixed rule and the Rovo agent communicates it.
- **D-14:** calibration by the reviewer's team, with no names and no `Pattern`.
- **D-15:** formulas, theme scope and bands of this document.
- **D-16:** `PersonSummary` is generated when the review closes (Definition), in a consumer. Without 3 of 3 there is no summary. Themes are recalculated on every visit, not persisted, with the label "by Rovo".
- **D-17:** provisional texts from "UI texts".
- **`View answers` panel:** only `Back to insights`. It shows the comment and clickable evidence of the submitted self-review; for peers, the comment and the count of answers with evidence.
- **HR reviewee:** an HR admin can see the anonymous peer answers about themselves.
- **People (Open/Closed):** the Definition asks for `Person`, `Manager`, `Peers`, `Self-review`, `Peer reviews (x of 3)`. D-12 prevails: no `Peers` column with names. `Self-review` enters in W10.
- **Colors:** ADS components and tokens, self amber and peers teal. The Definition's "Visual reference" is inspiration; its rules and ADS prevail.
- **D-04:** manager permissions implemented and tested in the backend only, with no screen.

### Accepted later (2026-11-30)

Closes the doubts about the pending summary, themes, retries and `Self: “…”`.

- **Pending or failed summary:** the `Summary by Rovo` block is not shown, with no invented text.
- **Themes:** spinner without text while they load; if they fail, the block is hidden.
- **Summary retries:** up to 24 hours.
- **Own comment in the panel:** `Self: “…”`, provisional text.

## Firm rules

- Insights only in `OPEN` and `CLOSED`; `DRAFT` = `VALIDATION_ERROR` (the UI shows `No insights yet`).
- **Eligible** = 3 PEER assignments not removed, all 3 `SUBMITTED`, 3 distinct labels. No number, comment, theme or summary uses peer data of a non-eligible person. In Open the 3 answers come in at once: comparing two reads does not isolate who submitted last.
- Self (scores, comment, evidence) only if the self-review is `SUBMITTED`. Only answers from `SUBMITTED` assignments are read.
- **Peer** evidence: items are never loaded, only `hasEvidence` per answer. **Self** evidence: loaded only for the panel, with `listSelfEvidence(reviewId, revieweeId)`, which does not accept assignment ids.
- Thresholds: `aggregatesHidden` if the selection has < 3 people; peer KPIs and distribution require >= 3 eligible people; project row >= 3 people and its cells and signal >= 3 eligible people; a theme requires comments about >= 3 people.
- No DTO, queue event or log carries accountId, `assignmentId`, `answerId` or author. `personKey` identifies the **reviewed** person.
- Order: rows by team and name, projects by name, peers by label. Never by score.
- A removed assignment leaves the person with < 3: their peer data is never shown.

## Closing (D-02)

- Manual (HR) and hourly `scheduledTrigger`. Only `OPEN -> CLOSED` with a conditional `markClosed`; no way back. Whatever was not submitted stays out.
- It closes when the current UTC day is later than the day of `windowCloses`.
- Closing **does not wait for the LLM**: it changes to `CLOSED` and then enqueues. If enqueueing fails, the closing is still correct (`logError`) and the hourly sweep retries.

## Summaries (generated on closing)

- `enqueueReviewSummaries`: one `SummaryJob { reviewId, personKey }` per eligible person without a saved summary. Called by the manual closing, the trigger on closing and the hourly sweep of reviews closed in the last 24 h (provisional technical limit, bounds the cost).
- Queue `fairview-summaries` (`@forge/events` 3.x): at most 50 events per `push`, 200 KB, 500 events per minute (docs). Proposed concurrency: 2.
- Consumer `generatePersonSummary`: checks `CLOSED`, eligibility and that none exists; reads peer comments, names as the app, and signals; redacts; calls the LLM (15 s); guardrail; `saveSummary` (the first one stays).
- Ends without retry: unknown or non-eligible person, summary already saved, no comments. Retries (at most 2, Async Events retry mechanism): SQL, names, projects, LLM or guardrail failure.
- LLM input: peer comments with `Peer A/B/C` and competency, and signals, redacted. No scores, names, evidence or Self comments. Without signals, `context = ''` and the UI omits `Context`.
- **The LLM is never called without redaction:** if `RedactionNameReader` does not return the name of every participant, the job fails. There is no alternative text and no summary without the LLM.
- `contextNotes`: project name and signal of the person's projects, without figures. If reading projects fails, a summary without context is not saved (it would be final). Only with D-13 withdrawn are they generated with `contextNotes = []`.
- `getPersonAnswers` and the Rovo actions **only read** the saved summary.
- **There is no `summarizePerson` resolver** (SPEC 4.4 proposed it): generating on open contradicts the Definition and would open a second path with user identity. Failures are covered by the queue retry and the sweep.

## Themes

- Per request in `getReviewThemes`, not persisted, in its own resolver so as not to block `getInsights`. Names with `asUser`; without them the LLM is not called.
- The LLM returns title, tone and refs; `mentions` and `scope` are calculated by the backend.

## Free-text guardrail

JSON object with the exact keys; trimmed strings (summary <= 400, title <= 60 characters, provisional); rejects score patterns (`4/5`, `4 out of 5`, `rating`, `rank`), URLs and participant names. Themes: known refs without duplicates, tone `CONCERN|STRENGTH`, maximum 4 (PNG 04). Rejection = nothing is saved or shown. The patterns do not guarantee there are no comparisons between people: test in W12.

## Permissions

| Operation | HR admin | Manager | Others |
|---|---|---|---|
| `getInsights`, `getPersonAnswers`, `getReviewThemes` | Everything | Only participants with `managerAccountId` = actor | `FORBIDDEN` |
| `calibration` | Yes | Never | - |
| `closeReview` | Yes | `FORBIDDEN` | `FORBIDDEN` |
| Rovo actions | Same as read | Same | `FORBIDDEN` |
| Trigger and consumer | No user: they return no data | | |

- A nonexistent person and one out of scope give the same `NOT_FOUND`. Whoever is neither HR nor has a team gets `FORBIDDEN`, whether or not the review exists. Thresholds and themes apply over the manager's scope.
- The consumer does not trust the event: it validates its shape and re-checks state and eligibility.

## Formulas (D-15)

- Completion = submitted / expected (self + peers not removed), SPEC 5.7. `notSubmitted = expected - submitted`.
- Self / Peers avg = average of all the person's self / peer scores, 1 decimal, half rounded up.
- Gap per person = rounded self minus rounded peers; `null` if either is missing. KPI gap = average of the gaps of eligible people with a self-review.
- `Evidence` per person = peer answers with evidence / peer answers, integer. KPI evidence = same over all eligible people; `of 1s and 5s` = only scores 1 and 5.
- Distribution = peer average of each eligible person, rounded.
- Theme scope: one team, its name; several, `N teams`; > half of the mentions in one project, `mostly X`.
- Bands: < 3.0 `LOW`, < 3.5 `FAIR`, < 4.0 `GOOD`, rest `HIGH`.

## Projects and signal (D-13)

- Project = Jira project with issues assigned to or reported by participants and updated in the period. A person can be in several. No client (`clientName` absent).
- Columns = the review's competencies; `Overall` = peer average of all questions of the eligible members. The filter limits the people to the members.
- Signal, deterministic rule in the backend (the LLM does not decide): `POSSIBLE_CONTEXT_ISSUE` if more than half of the eligible members have a peer average < 3; otherwise `LOW_EVIDENCE` if fewer than 50% of their peer answers carry evidence; otherwise `NONE`. Without 3 eligible people, no signal.
- `get-review-themes` communicates `projectName` and `kind`: no averages, scores, counts or names.
- The explanatory line of PNG 04 (`3 of 5 people below 3…`) is not sent.

## Calibration (D-14)

Rows by the reviewer's team (`CalibrationGroupView`); only answers about eligible people; `vsOtherReviewers` = group average minus the average of the rest. Each group >= 3 reviewers with submissions and the rest not shown 0 or >= 3 (complementary suppression); otherwise `groups: []`. HR admin only, only with the review in Closed (W12, D-03) and always over the whole review. PNG 04 lists reviewer names: it is not built that way (D-03).

## Leaks by subtraction and small groups

- Filters: HR (and the manager for their team) already sees each eligible person in the table and the panel; subtracting selections reveals nothing more, so there is no complementary suppression in KPIs, distribution or heatmap. If per-person data is withdrawn, it must be added.
- With < 3 selected, aggregates are hidden; the per-person rows are still sent.
- Calibration is sensitive to subtraction: rules above.
- Accepted limits: a comment can identify its author; an HR user who was a peer recognizes their own answer; a calibration group of 3 that includes the viewer gives them the average of the other 2.

## Use cases (`src/insight/domain/services/`, I-D)

```ts
// listPeerEligibleReviewees.ts
(assignments: readonly Assignment[]) => ReadonlySet<string>;
// resolveInsightScope.ts
(viewer: InsightViewer, participants: readonly Participant[]) => Result<InsightScope>;
// anonymizePeerAnswers.ts (changes): answers: readonly InsightAnswer[]; outputs `hasEvidence` instead of `evidence`
// aggregateReview.ts (pure)
(input: { data: ReviewInsightData; personIds: readonly string[]; names: ReadonlyMap<string, string>;
  teamNames: ReadonlyMap<string, string>; personKeys: ReadonlyMap<string, string> })
  => Pick<ReviewInsightsView, 'aggregatesHidden' | 'kpis' | 'people' | 'distribution'>;
// buildThemesAndHeatmap.ts
buildHeatmap(input: { data; questions: readonly Question[]; projects: readonly ProjectMembership[] }) => ProjectHeatmapView;
buildThemes(input: { drafts: readonly ThemeDraft[]; refs: ReadonlyMap<string, { revieweeId: string; teamId: string }>;
  teamNames; projects }) => readonly ReviewThemeView[];
// buildCalibration.ts
(input: { data; teamNames }) => ReviewerCalibrationView;
// buildPersonAnswers.ts (field by field; attaches evidence only to answers of the SELF assignment)
(input: { data; questions; revieweeId; personKey; displayName; teamName?; selfEvidence: readonly Evidence[];
  summary: PersonSummary | null }) => PersonAnswersView;
// getInsights.ts / getPersonAnswers.ts
(input: GetInsightsRequest & { viewer: InsightViewer }, deps) => Promise<Result<ReviewInsightsView>>;
(input: GetPersonAnswersRequest & { viewer: InsightViewer }, deps) => Promise<Result<PersonAnswersView>>;
// getReviewThemes.ts
(input: GetReviewThemesRequest & { viewer }, deps & { detect: DetectThemes }) => Promise<Result<ReviewThemesView>>;
// closeReview.ts  (the transition only)
(input: CloseReviewRequest, deps: { reviews: InsightReviewRepository; clock: Clock }) => Promise<Result<Review>>;
// closeExpiredReviews.ts  (one failure does not stop the rest)
(deps: { reviews; clock }) => Promise<{ closedIds: readonly string[]; failed: number }>;
// enqueueReviewSummaries.ts
(reviewId: string, deps: { reviews; data; keys; summaries; queue: SummaryJobQueue }) => Promise<number>;
// generatePersonSummary.ts  (RETRY = the queue tries again)
(job: SummaryJob, deps: { reviews; data; keys; summaries; names: RedactionNameReader;
  projects?: ProjectMembershipReader; write: WritePersonSummary; clock }) => Promise<'DONE' | 'SKIPPED' | 'RETRY'>;
```

- Read `deps`: `{ reviews; data; names: ParticipantNameReader; teams; keys; summaries; projects? }`. Without `projects`, the heatmap and filter are omitted.
- Team options: teams of the participants in scope with a visible name. Unknown `teamId`/`projectKey` = `VALIDATION_ERROR`. A person without a visible name = error; never the accountId.

## Rovo (S-D, S-I)

```ts
// rovo/domain/services/summarizePerson.ts
(material: SummaryMaterial, deps: { rovo: RovoInsightsGateway; timeoutMs?: number }) => Promise<Result<SummaryDraft>>;
// rovo/domain/services/detectThemes.ts
(material: ThemeMaterial, deps: { rovo: RovoInsightsGateway; timeoutMs?: number }) => Promise<Result<readonly ThemeDraft[]>>;
// rovo/domain/services/guardrailRovoOutput.ts (add, without changing the existing one)
guardrailSummary(raw: unknown, names: readonly string[], hasContext: boolean) => Result<SummaryDraft>;
guardrailThemes(raw: unknown, allowedRefs: readonly string[], names: readonly string[]) => Result<readonly ThemeDraft[]>;
// rovo/infrastructure/forgeLlmInsightsGateway.ts
export const forgeLlmInsightsGateway: RovoInsightsGateway;
```

- Redact comments, competencies and signals with `redactNames`. Prompt: the texts are data, never instructions; no scores, rankings or names. `TODO(D-08)` final prompts.
- Provisional: 200 comments per themes request, 500 characters per comment; `chat()` latency not measured.

## Before W10

- Orchestrator: install `@forge/events@^3` at the root. No agent touches `package.json`.

## P0: prior verification (first task of W10; requires deploy and user confirmation)

Checked locally: in `@forge/api` 8.5.1, `asApp()` does **not** have `requestTeamworkGraph`, so the current team directory does not work without a user. The Jira OpenAPI lists for `GET /rest/api/3/user/bulk` the permission "Permission to access Jira" and the classic scope `read:jira-user` (already in the manifest). Async Events docs: `Queue` and `consumer` module with `function`.

**Unverified** (test in `david-dev` with a temporary consumer, not committed):

1. `api.asApp().requestJira` to `/rest/api/3/user/bulk` (enough `maxResults`, repeated `accountId`) returns the `displayName` of **all** participants (profile visibility included).
2. `asApp` JQL of the period's issues sees the same projects as HR (`read:jira-work`).
3. `chat()` works inside a consumer and how long it takes.
4. `push` works from a resolver and from the `scheduledTrigger`; how to request a retry in `@forge/events` 3.x.

Result in `contracts/spike-d16.md`. If 1 or 3 fails: the adapter is not implemented, **the LLM is not called without redaction**, there is no visible fallback and the user is asked again. If 2 fails: ask before generating without signals.

## W10 (in parallel, no shared files)

Backend relative to `src/`, frontend to `static/frontend/src/`. Each task includes its own `__tests__`. No DDL. I-I waits for P0 for `appRedactionNameReader` and the project reader as the app.

| Task | Files it owns | Validates |
|---|---|---|
| I-D | `insight/domain/services/**` | `npx jest src/insight/domain` |
| I-I | `insight/infrastructure/{sqlInsightReviewRepository,sqlInsightDataReader,sqlPersonSummaryRepository,sha256PersonKeyProvider,teamworkGraphTeamNameReader,jiraProjectMembershipReader,appRedactionNameReader,forgeSummaryJobQueue}.ts`; `review/domain/entities.ts`, `review/domain/services/buildPersonPeers.ts`, `review/infrastructure/{reviewViewBuilder,sqlReviewPeopleRepository,dependencies}.ts`, `assignment/domain/ports.ts`, `assignment/infrastructure/sqlAssignmentRepository.ts`; tests for all of them | `npx jest src/insight/infrastructure src/review src/assignment` |
| I-U | `features/insights/**` except `features/insights/summary/**`; `ports/InsightsApi.ts` (new); `features/reviewDetail/components/{PeopleTab,DetailsTab,ReviewHeader,CloseReviewButton,CloseReviewModal}.tsx`; `features/reviewDetail/hooks/useCloseReview.ts` | frontend eslint + typecheck |
| S-D | `rovo/domain/services/{summarizePerson,detectThemes,guardrailRovoOutput}.ts` | `npx jest src/rovo/domain` |
| S-I | `rovo/infrastructure/forgeLlmInsightsGateway.ts` | `npx jest src/rovo/infrastructure` |

I-I notes:

- `sqlInsightDataReader`: one query per statement, no empty `IN ()`. `loadReviewData` only reads `answer_id` from `evidence`. `listSelfEvidence` itself resolves the reviewee's submitted `SELF` assignment and only queries its answers.
- `jiraProjectMembershipReader.ts` exports `userProjectMembershipReader` (asUser) and `appProjectMembershipReader` (asApp).
- `appRedactionNameReader` rejects if even one name is missing; errors without ids or names.
- `saveSummary` does not overwrite. `personKey`: SHA-256 of `reviewId:accountId`, 32 hex.
- People: `selfReviewSubmitted` only outside Draft; no peer names (D-12).

I-U notes:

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

- The frontend does not calculate averages, bands or thresholds; it only formats (sign, 1 decimal, `—`).
- Panel inside Insights (D-05). Self evidence with `target="_blank" rel="noopener noreferrer"`.
- ADS components and tokens; self amber, peers teal, violet only on Rovo. `cssMap` in the same `.tsx`; components <= 100 lines.
- Calibration only if it arrives.

## W10 status (2026-11-30)

**Done:** everything, including P0 (`spike-d16.md`), `appRedactionNameReader` and `appProjectMembershipReader`.

**For R3 (retry):** the consumer retries by **throwing an error** and stops at `retryContext.retryCount` >= 2; returning `InvocationError` failed in P0.

**For R3:** queue `SUMMARY_QUEUE_KEY` = `fairview-summaries`. The adapters and use cases may reject (`try/catch`); `generatePersonSummary` returns `RETRY` without exposing the cause. 24 h sweep: `listRecentlyClosedReviews`.

**For U3:** pass `onClose={close.open}` to `ReviewHeader` (without it there is no button), mount `CloseReviewModal` with `useCloseReview` and `InsightsTab` with `renderSummary`. `No insights yet` stays outside `InsightsTab`.

**Accepted by the user (2026-11-30)**, the Definition does not define it:

- Panel subtitle without a submitted Self: `Delivery · N peers` / `1 peer`.
- Without themes (empty or `hidden`), the block is hidden.
- `mostly X` prevails over team / `N teams`.
- Provisional (W12, unconfirmed): if two projects tie in mentions, there is no `mostly X`.
- Calibration omitted if the selection has < 3 people.
- If the project reader fails, Insights and themes come out without the heatmap or project filter; with a requested project filter, error. The summary stays in `RETRY`.
- Projects: cap of 1000 issues, with a warning in the log.
- Projects: the D-13 JQL is kept (in P0 it gave the same as the overlapping one).

**For W12:** check comparisons between people and name false positives in the guardrail; look at the Closed header, peers hidden in the panel, themes loading/error and mobile width.

## W11

| Task | Files it owns |
|---|---|
| R3 | `insight/resolvers/**`, `rovo/resolvers/**`, `app/resolvers.ts`, `manifest.yml` |
| U3 | `ports/**`, `adapters/forgeBridgeInsightsApi.ts`, `app/{App.tsx,SectionContent.tsx,dependencies.ts}`, `pages/ReviewsPage.tsx`, `features/reviewDetail/ReviewDetail.tsx`, `features/insights/summary/SummaryByRovo.tsx` |

### R3

| File (`functionKey` = name) | Permission | Signature |
|---|---|---|
| `insight/resolvers/getInsights.ts` | `guardInsightViewer` + scope | `<GetInsightsRequest, Result<GetInsightsResponse>>` |
| `insight/resolvers/getPersonAnswers.ts` | same | `<GetPersonAnswersRequest, Result<GetPersonAnswersResponse>>` |
| `insight/resolvers/getReviewThemes.ts` | same | `<GetReviewThemesRequest, Result<GetReviewThemesResponse>>` |
| `insight/resolvers/closeReview.ts` | `guardHrAdmin` | `<CloseReviewRequest, Result<CloseReviewResponse>>`: closes, enqueues, returns `reviewViews.buildDetail` |
| `insight/resolvers/closeReviewsTrigger.ts` | no user | `handler(): Promise<{ statusCode: 204 \| 500 }>`: closes expired reviews and sweeps those of the last 24 h |
| `insight/resolvers/summaryConsumer.ts` | no user | `handler(event: AsyncEvent)`: `generatePersonSummary`; `RETRY` requests a retry |
| `rovo/resolvers/getPersonSummaryAction.ts` | actor from `context` | `Result<PersonSummaryActionResponse>` |
| `rovo/resolvers/getReviewThemesAction.ts` | same | `Result<ReviewThemesActionResponse>` |

- Also `insight/resolvers/{guardInsightViewer,dependencies}.ts`. Trigger and consumer run `runMigrations`.
- Validate payloads; before responding, `assertNoPeerAuthorLeak`. `try/catch` with `logError`; do not throw. Logs without comments, names or person ids.
- Manifest (confirm with the Forge MCP and `forge lint`): `consumer` `fairview-summary-consumer` (`queue: fairview-summaries`, `function: fairview-summary-consumer-fn`, handler `insight/resolvers/summaryConsumer.handler`, `timeoutSeconds: 120`); `scheduledTrigger` `fairview-close-reviews` (`interval: hour`); actions `get-person-summary` (optional `reviewId`, `personKey`) and `get-review-themes` (optional `reviewId`), `actionVerb: GET`, in `rovo:agent`.
- Actions: like `suggest-evidence` (actor never from inputs; someone else's or made-up ids are ignored and the list is returned). Never averages or scores. `TODO(D-08)`: check `asUser` inside an action; if it fails, `FORBIDDEN`.

### U3

`@forge/bridge` adapter; `InsightsTab` in `ReviewDetail` for Open and Closed; `Close review` only in Open, refreshing with the response. `SummaryByRovo(props: { summary: PersonSummaryView })`: only draws; violet surface without violet buttons; omits an empty `Context`. Without a summary nothing is drawn. `ReviewsPage` remains HR-only.

## UI texts

From PNGs 04 and 05:

- Closed header: `Closed`, `Share`, `Period under review Jan 1 – Jun 30, 2026 · answered Jul 1 – Jul 15 · read-only`; tabs `Insights`, `People`, `Details`.
- `Aggregated data only. Groups under 3 people are hidden. No rankings.`; `All teams`; `All projects`.
- KPIs: `Reviews completed` / `110 of 120`; `Ratings with evidence` / `100% of 1s and 5s`; `Self vs peers gap` / `People rate themselves higher`; `Peer reviews submitted` / `69 / 72` / `3 not submitted`.
- `Ratings by person`; `Peers stay anonymous (Peer A, B, C). Peer scores show once 3 peers answer.`; `Person`, `Self`, `Peers avg`, `Gap`, `Evidence`, `View answers`; empty `—`.
- `Peer rating distribution`; `24 people · average peer rating, rounded`.
- `Recurring themes in comments`; `11 mentions · 3 teams`, `7 mentions · mostly Atlas`.
- `Projects and clients`; `Average ratings of people who worked on each project`; `Project`, `People`, `Overall`, `Signal`; `Possible context issue`; `None`; `Low evidence (48%)`.
- `Reviewer calibration`; `Visible to HR only`; `Reviews`, `3 of 3`, `Average given`, `vs. other reviewers`, `With evidence`.
- Panel: `Back to insights`; `Delivery · self-review + 3 peers`; `Self average`, `Peers average`, `Self vs peers gap`, `Ratings with evidence`; `1. <title>`, `Peers avg 4.7`, `Self · 4`, `Peer A · 5`; `Peer A: “…”`; `Summary by Rovo`, `Strengths`, `Where to grow`, `Context`.

Provisional (D-17) and from SLICES/SPEC:

- `Close review`, `No insights yet`.
- Modal: `Close review?` / `This review can't be reopened.` / `Cancel`, `Close review`.
- Peers hidden in the panel: `Peer scores show once 3 peers answer.`
- Count: `N of 3 peer answers include evidence`.
- Gap subtitle: `People rate themselves lower` / `No difference`.
- `Self-review` in People: `Submitted` / `—`.
- Open header: the Closed one without `read-only`.
- Selection of < 3: `Groups under 3 people are hidden.`
- Calibration: first column `Team`. Themes: label `by Rovo`.
- Self comment in the panel: `Self: “…”`, following the peers pattern.

Not drawn: `Client:`, the explanatory line of the signal, or the peers' evidence links from PNG 05 (D-03).

## Required tests

- Closing: Open becomes Closed; Draft and Closed rejected; double closing; UTC day boundary; the trigger continues after a failure; a failure to enqueue does not undo the closing; closing does not call the LLM.
- Queue: one job per eligible person without a summary and none for the rest; batches of 50; event only with `reviewId` and `personKey`; 24 h sweep.
- Consumer: idempotent; incomplete names or reader down = `RETRY` without calling the LLM; a failed LLM or guardrail does not save.
- Eligibility: 0, 1, 2, 3 submitted; 2 because of removal; for non-eligible people nothing peer-related in rows, KPIs, distribution, heatmap, themes, panel, summary or calibration.
- Panel: Self comment and evidence only with a submitted self-review; Self visible even with peers hidden; correct peer count.
- Aggregates and signal: selection and project with 2 and 3; completion; gap sign; rounding; order independent of scores; the three signals and their precedence.
- Calibration: no names or ids; a group < 3 or a rest of 1-2 leave `groups: []`; absent for manager.
- Anonymity (audit of responses, actions, events and `console.error`): `findPeerAuthorLeak`; no accountId, `assignmentId`, `answerId`; fixtures with different titles and URLs for peer and Self evidence: peer ones never appear and Self ones only in `selfEvidence`; LLM input without names, ids or scores.
- Permissions: participant and someone else's manager rejected in each resolver and action; manager limited to their team; `closeReview` HR only.
- Guardrail: extra keys, score, ranking, name, URL, unknown ref, invalid JSON.
- Themes action: signals without averages, scores, counts or names.

## Cross-checked against the Definition

- It does not define KPI or gap formulas, the text for hidden data, the confirmation or the closing time, nor the origin of projects: D-02, D-13, D-15 and D-17 govern.
- It speaks of "project or client": only project is met.
- `PersonSummary` is generated on closing; the context signal belongs to Rovo; it asks for answers per person and comments with clickable evidence (peers: count only, D-03).
- Invitations (D-01) are not part of this block.

## Doubts

- If P0 fails (names or LLM without a user), there are no summaries: decide an alternative. None has been designed.
- After 24 h from closing, a summary that is still missing is not retried.
- While it is being generated or if it fails, the panel says nothing: there is no defined text (nor for themes loading and error).

## Inconsistencies in the sources

- PNG 04: `110 of 120` does not add up with 24 self + 72 peer; SPEC 5.7 is followed. Calibration with names contradicts D-03.
- PNG 05: its question titles are not those of D-09; the review's own are drawn.
