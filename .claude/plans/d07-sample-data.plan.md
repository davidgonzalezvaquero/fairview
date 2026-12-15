# Plan D-07: sample data inside the app

Author: `architect`, 2026-12-08. Specification: `docs/DECISIONS.md`, section "D-07 — Sample data inside the app" (option B, with the user's 4 answers). No product code has been written. Everything that D-07 and the code do not settle is in section 10 ("Open questions"); none of it has been decided.

Legend: [V] verified in the code or the local types; [P] architect's proposal, derived from D-07; [D] question for the user (section 10).

## 0. Scope

Covers: a *Sample data* section in `Settings` (`Add sample data`, `Remove sample data`, a warning when there is no team of 4+), two sample reviews (one Closed with answers, one Open with real tasks for the person who loads it), isolation, and the question of the install event.
Out of scope: loading on install (conclusion in section 8: button only), fictional people (option C, discarded), later synchronization, migrating the current data of `one-atlas-aklz` (answer 4).

Open decisions that affect this: none left unresolved. D-07 is closed on what was decided; whatever was not decided is marked [D].

## 1. SQL migration

Files: `src/shared/infrastructure/sql/schema.ts` and `migration.ts`.

[V] Migrations are `CREATE_*` constants in `schema.ts`, enqueued with a `vNNN_...` name in a single `migrationRunner` (`migration.ts`); the latest is `v014_create_closed_notices_table`. The runner remembers what has already been applied; `runMigrations()` is called from the hourly trigger and from the guards.

```ts
// schema.ts
/** D-07: reviews loaded as sample data. Not a business state. 0 for every existing row. */
export const ADD_REVIEWS_IS_SAMPLE_COLUMN =
  `ALTER TABLE reviews ADD COLUMN is_sample BOOLEAN NOT NULL DEFAULT 0`;

// migration.ts
.enqueue('v015_add_reviews_is_sample', ADD_REVIEWS_IS_SAMPLE_COLUMN)
```

Notes:
- Do NOT touch `CREATE_REVIEWS_TABLE` (v001): a new installation runs v001 and then v015; if v001 already had the column, v015 would fail with a duplicate column. `ALTER ... ADD COLUMN IF NOT EXISTS` is not assumed in Forge SQL: idempotency comes from the runner.
- No index (small table, low cardinality).
- No columns are needed in other tables: `questions`, `participants`, `assignments`, `person_summaries`, `review_themes`, `closed_review_notices` hang off `review_id`; `answers` and `evidence` hang off `assignments` (as in the Draft deletion, `sqlReviewRepository.ts`).
- The "owner" of a sample (whoever loaded it) is `reviews.created_by` [V: it already exists and does not leave the backend, `reviewViewBuilder.toBaseView` removes it]. No column is added.
- `sqlReviewRepository`: add `is_sample` to `SELECT_REVIEWS` and to `toReview` (`isSample: Boolean(Number(row.is_sample))`; `UPSERT_REVIEW` does not touch it, so `saveDraft` never creates or changes a sample).

## 2. Contract

### 2.1 Shared types

`src/shared/types/domain.ts` (modify): add to `Review`

```ts
/** D-07: loaded as sample data. Absent means a real review. */
readonly isSample?: boolean;
```
Optional so as not to touch every test fixture. `ReviewBaseView = Omit<Review,'createdBy'> & ...` inherits it: it reaches `ReviewSummaryView` and `ReviewDetailView` with no further changes. It does not identify anyone (D-03 intact).

`src/shared/types/sampleData.ts` (new) and a line `export * from './sampleData';` in `index.ts`:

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
`EmptyRequest` already exists for status and remove. No DTO carries `accountId`, `assignmentId` or per-person data.

### 2.2 New resolvers (`Result<T>`, never throw, `logError` before returning the error)

Register in `src/app/resolvers.ts` (the `handlers` map) and in the frontend with `invoke`.

| Resolver (functionKey) | Request | Response | Permission |
| --- | --- | --- | --- |
| `getSampleDataStatus` | `EmptyRequest` | `Result<SampleDataStatusResponse>` | `guardJiraAdmin` |
| `addSampleData` | `AddSampleDataRequest` | `Result<AddSampleDataResponse>` | `guardJiraAdmin` |
| `removeSampleData` | `EmptyRequest` | `Result<RemoveSampleDataResponse>` | `guardJiraAdmin` |

Permission [V]: `src/identity/resolvers/guardJiraAdmin.ts` (`identity.isJiraAdmin`, `ADMINISTER` permission), the same one used by `getSettings` and `setHrGroup`. An HR admin who is not a Jira administrator gets `FORBIDDEN`. The `settings` menu is shown only to `JIRA_ADMIN` [V `resolveMenuForUser.ts`].
`listTeams` is not reused because it requires `guardHrAdmin`, and a Jira administrator is not necessarily an HR admin when a group is saved (D-06).

`addSampleData` errors (existing `Result` codes): `VALIDATION_ERROR` (team does not exist or has fewer than 4 people; `teamId` is not a string), `INTERNAL_ERROR` (signals or write failed; message without ids). The user-visible error texts are [D].

### 2.3 Changes to the ports of the existing domain (the compiler forces a decision at every call)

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
// ReviewRepository.listReviews(query: ListReviewsQuery)   // query is no longer optional
```
```ts
// src/insight/domain/ports.ts  (InsightReviewRepository)
listReviewsByStatus(status: 'OPEN' | 'CLOSED', samples: SampleScope): Promise<readonly Review[]>;
```
`getReview(id)` does NOT filter: HR needs to open a sample by id. Each by-id reader applies `isReviewVisibleTo` (section 4).

## 3. New entity and use cases

New entity `src/sample/` (the use case touches review, participant, assignment, answer, evidence and insight; none of them owns it). Update `src/README.md` and `AGENTS.md` §4.1 (list of entities) when implementing it [P, to confirm].

### 3.1 Ports (`src/sample/domain/ports.ts`)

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
Clock: reuse the `Clock` that already exists in `review/domain/ports.ts` (`now(): IsoDateTime`).
Reused unchanged: `TeamDirectoryGateway` (`participant/domain/ports.ts`, `listTeams`, `listTeamMembers`), `CollaborationSignalsGateway`/`IdProvider`/`RandomSource` (`assignment/domain/ports.ts`), `EvidenceSource`/`FilterEvidenceByPeriod` (`evidence/domain/ports.ts`), `QUESTION_TEMPLATE` (`review/domain/entities.ts`, D-09).

### 3.2 Use cases (`src/sample/domain/services/`, one per file)

| File | What it does |
| --- | --- |
| `getSampleDataStatus.ts` | Lists teams (`listTeams` + `listTeamMembers` for all, counted in memory like `review/resolvers/listTeams.ts`), keeps those with ≥ 4 members (constant `SAMPLE_MIN_TEAM_SIZE = 4`) and counts samples. |
| `addSampleData.ts` | Orchestrates: validates the team, gathers members, `assignPeers`, evidence, builds the set, `insertSet`, enqueues summaries. If anything fails after writing has started: `removeByIds` and error. |
| `removeSampleData.ts` | Calls `removeAll` and returns the count. |
| `validateSampleTeam.ts` | `teamId` exists, members ≥ 4 (and ≤ `SAMPLE_MAX_PEOPLE`, [D]). |
| `buildSampleReviews.ts` | The two `Review`s (ids, names [D], period, window [D], statuses, `launchedAt`, `closedAt`, `createdBy`, `isSample: true`) and the questions from `QUESTION_TEMPLATE` with new ids. |
| `cloneSampleAssignments.ts` | From the output of a **single** `assignPeers` call, generates the assignments of the Closed review (all `SUBMITTED`) and of the Open one (all `NOT_STARTED`), with new ids and the same pairs, labels and reasons. |
| `gatherSampleEvidence.ts` | Real evidence per reviewee (see 3.4). |
| `pickSampleRating.ts` | Rating rule (see 3.5). |
| `composeSampleComment.ts` | Template comment (see 3.6). |
| `buildSampleAnswers.ts` | Answers and evidence of the Closed review: for each `SUBMITTED` assignment and question, `pickSampleRating` + `composeSampleComment` + attach evidence. |
| `mapWithConcurrency.ts` | Concurrency limit (8) for HTTP calls to the Teamwork Graph (the current helper lives in `assignment/infrastructure`, and `domain` does not import infrastructure). |

### 3.3 Real assignment algorithm (reuse)

[V] `assignPeers(input, { collaborators, ids, random })` (`assignment/domain/services/assignPeers.ts`): score 3·issues + 1·comments + 2·pages + 2·goals, limit of 3 per reviewer (`PEER_LIMIT`), `Same team` fallback (`FALLBACK_REASON`), human-readable reason `describeCollaboration`, labels `Peer A/B/C` shuffled with a cryptographic `RandomSource` and persisted. `saveReviewWithPeople` already calls it this way.
Plan:
1. `participants = listTeamMembers([teamId])` → `Participant { reviewId, accountId, teamId, managerAccountId: undefined }` (empty manager, D-04/D-07).
2. A single call to `assignPeers` with `periodFrom = today−90 days`, `periodTo = today` and the real gateway `createTeamworkGraphCollaboratorsGateway()` [V `assignment/infrastructure/collaboratorsGateway.ts`, `asUser` = the person loading]. Signals are computed once: the shared snapshot only lives while the request is in flight.
3. The `reviewId` of that computation = the Closed review's; the Open one is obtained with `cloneSampleAssignments` (same pairs, new ids, `status NOT_STARTED`). This way the signals are not paid for twice and there are not two different distributions.
4. If the computation fails: `INTERNAL_ERROR`, nothing written (like `saveReviewWithPeople`: "if any query fails, the save returns an error", D-10).
No changes to `assignPeers`; the existing tests remain valid.

### 3.4 Evidence (same source as `suggest-evidence`, Jira only)

[V] `suggestEvidence` calls `searchEvidenceSources(query, { sources, filterByPeriod, onFailure, timeoutMs })` with `evidenceSources` (4 sources) and `jiraEvidenceSource.searchItems` (`atlassianUserAssigned/ReportedJiraWorkItems` + comments, `asUser`, `rovo/infrastructure/jiraEvidenceSource.ts`).
Plan: `gatherSampleEvidence` calls `searchEvidenceSources` with `sources: [jiraEvidenceSource]` (injected), `filterByPeriod = filterEvidenceByPeriod`, `limit: 10`, `timeoutMs: 8000`, one reviewee at a time, with `mapWithConcurrency(8)`. It returns an in-memory `Map<accountId, readonly EvidenceCandidate[]>`; nothing is sent to the LLM or to the client.
- A source failure for one person (`null`) is treated as "no evidence" (ratings 2–4) and logged with `logError` without ids. [D]: degrade or abort.
- The stored fields come from `EvidenceCandidate`: `type 'JIRA'`, `externalId` (key), `title`, real `url`; `suggested_by_rovo = false` (no LLM was involved) [D].
- Jira issues only: titles of restricted pages are not stored (D-07/D-10).
- The resolver's 25 s budget: see risk R1.

### 3.5 Rating rule (`pickSampleRating(hasEvidence, random)`)

- `hasEvidence` = the reviewee has ≥ 1 candidate; only then is the range 1–5; otherwise 2–4.
- Every answer with rating 1 or 5 attaches ≥ 1 evidence (the peers rule of `AGENTS.md` §7). The others attach 0–2.
- Randomness: cryptographic `RandomSource` (the same port), never derived from `reviewerId`, `revieweeId`, `collaborationScore` or signals. The ratings are not an assessment: they are made up and declared as such (AI does not score; there is no AI here either).
- Distribution weights: constants in a single file, made-up values [D].
- The SELF assignments of the Closed review also carry answers (same rule; evidence in Self is optional).

### 3.6 Template comments (no LLM)

`composeSampleComment(rating, competency, evidence | undefined, random)`: picks a template per rating band and competency, and interpolates `{key} {title}` of the evidence (e.g. "Drove MC-64 Newsletter automation setup through to done"). Without evidence: a generic template with no citation. Rules: no proper names or references to the reviewer (D-03); title truncated to a fixed length; templates in a single data file. **The template texts are not approved**: the list is requested from the user [D]; until then the implementer uses 2 placeholders per band marked `TODO(D-07)`.

### 3.7 The two reviews

| | Closed | Open |
| --- | --- | --- |
| `status` | `CLOSED` directly (never goes through Draft) | `OPEN` directly |
| Period | `periodFrom = today−90`, `periodTo = today` (D-07) | same |
| Window and dates | [D] proposal: `windowOpens = windowCloses = today`; `launchedAt = closedAt = now` (so `closesEarly` does not appear) | [D] proposal: `windowOpens = today`, `windowCloses = today+30` |
| Assignments | all `SUBMITTED` (SELF + peers) | all `NOT_STARTED`; the person loading sees their real tasks |
| Answers/evidence | yes (`buildSampleAnswers`) | none |
| Manager | empty | empty |
| Summary | on insert: `enqueueReviewSummaries(closedId)` (same use case the `closeReview` resolver uses), best effort; the hourly trigger `closeReviewsTrigger` retries those closed in the last 24 h [V]. The `summaryConsumer` consumer generates with Forge LLM "by Rovo" as in a real review. Themes are generated on their own on the first visit (D-16 revised). | n/a |

`createdBy` = `accountId` of the person loading (comes from the guard, not from the payload).
Write order: `reviews` → `questions` → `participants` → `assignments` → `answers` → `evidence`, in `INSERT ... VALUES (...),(...)` batches of ≤ 100 rows, sequential. With N people there are ≈ 8·N assignments per review and 5 questions: dozens of statements, not one per row nor in parallel.

## 4. Isolation: what it excludes or marks, and where

Rule [P, from D-07]: a sample is visible (a) to HR admin in Reviews and in the Insights of that review by id; (b) to the person who loaded it in My reviews, My results and Rovo `suggest-evidence` for their tasks; (c) to no one else. Outside general Insights for everyone.

New function `src/review/domain/services/isReviewVisibleTo.ts`: `(review, accountId) => !review.isSample || review.createdBy === accountId`. With its own test.

| # | Place (file) | Today [V] | Change |
| --- | --- | --- | --- |
| 1 | `review/infrastructure/sqlReviewRepository.ts` `listReviews` | no filter | apply `samples`: `NONE` → `WHERE is_sample = 0`; `OWNED_BY` → `(is_sample = 0 OR created_by = ?)`; `ALL` → no filter. Combine with `status`. |
| 2 | `review/domain/services/listReviews.ts` (HR list) | all | `samples: ALL` (HR sees everything, with a label) |
| 3 | `insight/infrastructure/sqlInsightReviewRepository.ts` `listReviewsByStatus` and `listReviewsManagedBy` | `listReviews({status})` | pass `samples`; `listReviewsManagedBy` → `NONE` (samples have no manager) |
| 4 | `insight/domain/services/loadCrossPeriodContext.ts` (cross-period Insights, `getCrossPeriodInsights`, `getCrossPeriodThemes`) | `listReviewsByStatus('CLOSED')` | `NONE` |
| 5 | `insight/domain/services/getMyResults.ts` | `listReviewsByStatus('CLOSED')` | `OWNED_BY actor` |
| 6 | `insight/domain/services/getMyResultDetail.ts` (`getReview`) | by id | `isReviewVisibleTo`; otherwise → `NOT_FOUND` (same response as a nonexistent id) |
| 7 | `insight/domain/services/closeExpiredReviews.ts` | `listReviewsByStatus('OPEN')` | `ALL` [D: is the sample Open review closed when `windowCloses` passes?] |
| 8 | `insight/domain/services/listRecentlyClosedReviews.ts` | `listReviewsByStatus('CLOSED')` | `ALL` (the summary sweep must cover the Closed sample) |
| 9 | `insight/domain/services/listTeamReviews.ts` | via `listReviewsManagedBy` | no change (see 3) |
| 10 | Insights of a review by id (`loadInsightContext`) | `getReview` | no change for HR; non-HR users only get in through manager scope and the sample has no manager |
| 11 | `answer/domain/services/buildMyAssignments.ts` (My reviews) | `getReview` per review | `if (!isReviewVisibleTo(review, actor)) continue` |
| 12 | `answer/domain/services/loadOpenAssignment.ts` (getAssessment, saveAnswer, submit, evidence) | `getReview` | `NOT_FOUND` if not visible |
| 13 | `answer/infrastructure/sqlPendingWorkRepository.ts` `COUNT_PENDING`, `LIST_UNDISMISSED_CLOSED`, `DISMISS` | joins `reviews` | `AND (r.is_sample = 0 OR r.created_by = ?)`: the menu counter and the closed-review notices do not count other people's samples |
| 14 | `identity/infrastructure/sqlParticipantRoleRepository.ts` `FIND_AS_PARTICIPANT` (today it does not join `reviews`) and `FIND_AS_MANAGER` | any `participants` row gives `PARTICIPANT` | join `reviews` and exclude other people's samples: without this, the whole loaded team would gain `My reviews`/`My results` in the menu |
| 15 | `rovo/resolvers/listVisibleReviews.ts` (`get-person-summary`, `get-review-themes`) | Open and Closed | `NONE` (the agent excludes them; [D] confirm "excludes" versus "marks") |
| 16 | `rovo/domain/services/selectSuggestionTarget.ts` `listPending` | `getReview` and `status OPEN` | `isReviewVisibleTo`: only the person who loaded it gets `suggest-evidence` for the Open sample |
| 17 | Invitations and notifications | [V] there is no sending code (D-01); `notifyPendingChanged` is frontend only | nothing to exclude |
| 18 | `review/infrastructure/reviewViewBuilder.ts` | `toBaseView` copies `Review` except `createdBy` | no change: `isSample` travels on its own; still no `createdBy` |
| 19 | Frontend: `features/reviews/components/ReviewsTable.tsx` (list) and `features/reviewDetail/components/ReviewHeader.tsx` (detail) | only `StatusLozenge` | `Sample` label (D-07 text) if `review.isSample`; ADS, tokens, no inline style |

No change is needed in `closeReview.ts` (HR can close the sample Open review by hand).
`deleteReview` and `launchReview` only operate on Draft; a sample is never Draft: no changes. `saveDraftReview`/`saveReviewWithPeople` cannot edit a sample (it is not Draft).
`cross_period_themes` is not filled in for samples (excluded in #4).

Per-element queries: the existing readers that already run one query per review (`getMyResults`, `listVisibleReviews`, `loadCrossPeriodContext`) grow with each set of samples; filtering in SQL (#1, #3) excludes them before the loop. See R2.

## 5. `Remove` and `Add` without per-element queries

`Remove` (`removeAll`): 9 fixed statements in series, children first, the number does not depend on how many samples there are (pattern of `DELETE_REVIEW_STATEMENTS` in `sqlReviewRepository.ts`, with a subselect instead of an id):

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
`reviews` goes last: if it fails midway, the samples are still identifiable and a retry is enough (like the Draft deletion, D-18). The returned count comes from a prior `SELECT COUNT(*)` over `is_sample = 1`, or from `affectedRows` of the last statement. `removeByIds` uses the same statements with `IN (?,?)` (one `?` per id, `bindParams(...ids)`), for the compensation of `Add`.

`Add`: always a new set (new ids; it does not look at what exists). External reads (non-SQL): one read of members, one of signals (shared snapshot), N of evidence with concurrency ≤ 8 and a deadline per source. Writes: sequential multi-row batches (section 3.7). Zero `Promise.all` over SQL. [V] `docs/ARCHITECTURE.md` "Queries per invocation" asks for a number of queries independent of the number of elements or, if that is not possible, in series or in small batches; the second is met. `replaceAssignments`/`replaceParticipants` are not reused (they insert row by row).

## 6. Anonymity D-03

- The three resolvers return only counts, teams and team names. No `accountId`, `assignmentId`, person name or label. Pass the answers through `assertNoPeerAuthorLeak` (`src/shared/anonymity.ts`) as the `closeReview` resolver does.
- `logError` without ids; evidence errors already come rebuilt (`shared/infrastructure/teamworkGraph.ts`, D-03).
- The A/B/C labels come from `assignPeers` (random and cryptographic, D-12); ratings, templates and attached evidence are chosen with `RandomSource` and never depend on `reviewerId`. The evidence belongs to the reviewee, the same for all of their possible reviewers.
- `answers.updated_at` = the same instant for all of them; nothing is ordered by reviewer.
- In Open/Closed the review UI already shows only `x of N` (D-12). Nothing new exposes reviewer names.
- Residual risk R3 (Open with a single real answer): see section 10.

## 7. `Review rules` texts (D-11)

The D-11 table was reviewed against the design: no statement becomes false.
- "Draft → Open → Closed; nothing editable after launch": samples are born Open/Closed without going through Draft, but nobody sees them in Draft; the text describes the product flow and remains true. Confirm with the user.
- "Automatic closing...": the sample Open review closes on its own after `windowCloses` [D].
- The rest (assignment, limit of 3, anonymity, 3/3 thresholds, evidence 1/5, Rovo) holds because the samples use the real algorithm and the same rules.
- If the questions about "the agent excludes/marks" or about pre-filling the Open review change anything, revisit the row "Rovo suggests and summarizes".
Documentation to update on closing: `docs/DECISIONS.md` (D-07 → implemented), `docs/DEMO.md` ("no answers are made up"), `docs/SEED_DATA.md`, `src/README.md`, `AGENTS.md` §4.1.

## 8. Can they be created on install (`avi:forge:installed:app`)? Conclusion: NO; button only

Facts [V]:
1. The manifest has no `trigger` or lifecycle event today.
2. Teamwork Graph and evidence are all called with `api.asUser().requestTeamworkGraph(...)` (`shared/infrastructure/teamworkGraph.ts:41`, `assignment/infrastructure/goalSignals.ts:40`, `participant/infrastructure/teamworkGraphTeamDirectory.ts:82`); Jira with `asUser().requestJira` (`rovo/infrastructure/siteRequest.ts`).
3. `@forge/api` 8.5.1 (`node_modules/@forge/api/out/index.d.ts`, lines 47–48 and 76–80): `requestTeamworkGraph` is only in `AsUserFetchMethods`; `asApp()` does not have it. Already established in `.claude/plans/contracts/block3.md` (P0) and discarded as option (b) in `.claude/plans/contracts/spike-d10.md`.
4. An install event runs without a user invocation (this is what D-07 answer 1 and `AGENTS.md` §5 say for triggers). Without a user there is no implicit `asUser()`.

Not verified (I could not consult the Forge documentation from this environment): whether the event payload includes the `accountId` of the person installing (I remember it as `installerAccountId`) and whether `asUser(userId?)` accepts an explicit id (signature in the `.d.ts`, line 79), but it is not established that a lifecycle event allows that impersonation or what consent it requires. Whoever checks this should look at the docs for "lifecycle events" and impersonation.

Even if it were technically possible, it clashes with D-07: (a) the team is chosen by the person who loads, and installation has no interface; (b) the person installing may not be a Jira administrator or see the same Teamwork Graph; (c) the event function's time is limited and the load takes around 25 s (R1); (d) at install time the app has not yet gone through consent or the migrations.
Proposed decision: button only, as D-07 answer 1 contemplates. Alternative if the user insists: a spike in `david-dev` with a temporary trigger, not committed.

## 9. Split for `domain-impl` and `ui-impl`, and tests

### 9.1 Order

**Step 0, sequential, done by `domain-impl` before launching anything** (fixes the contract): `src/shared/infrastructure/sql/schema.ts`, `migration.ts`, `src/shared/types/domain.ts`, `src/shared/types/sampleData.ts`, `src/shared/types/index.ts`, `src/review/domain/ports.ts` (`SampleScope`, `ListReviewsQuery`), `src/insight/domain/ports.ts`, `src/sample/domain/ports.ts`. With this `ui-impl` can already start.

**Step 1, in parallel** (no shared files):

| Task | Owner | Files |
| --- | --- | --- |
| B-sample-domain | `domain-impl` A | `src/sample/domain/services/*.ts` (3.2) and `__tests__` |
| B-sample-infra | `domain-impl` B | `src/sample/infrastructure/sqlSampleDataRepository.ts` (+ test with mocked SQL) and `src/sample/infrastructure/dependencies.ts` (composition root: real signals gateway, `jiraEvidenceSource`, `teamworkGraphTeamDirectory`, summary queue) |
| B-iso-review | `domain-impl` C | `review/infrastructure/sqlReviewRepository.ts`, `review/domain/services/{listReviews,isReviewVisibleTo}.ts`, `review` tests |
| B-iso-answer | `domain-impl` D | `answer/domain/services/{buildMyAssignments,loadOpenAssignment}.ts`, `answer/infrastructure/sqlPendingWorkRepository.ts`, tests |
| B-iso-insight | `domain-impl` E | `insight/infrastructure/sqlInsightReviewRepository.ts`, `insight/domain/services/{loadCrossPeriodContext,getMyResults,getMyResultDetail,closeExpiredReviews,listRecentlyClosedReviews}.ts`, fixtures `insightFakes.ts`/`crossPeriodFakes.ts`, tests |
| B-iso-identity-rovo | `domain-impl` F | `identity/infrastructure/sqlParticipantRoleRepository.ts`, `rovo/resolvers/listVisibleReviews.ts`, `rovo/domain/services/selectSuggestionTarget.ts`, tests |
| F-settings | `ui-impl` | `static/frontend/src/ports/SampleDataApi.ts`, `adapters/forgeBridgeSampleDataApi.ts`, `features/settings/components/SampleDataSection.tsx` (+ subcomponents), `features/settings/hooks/useSampleData.ts`, `pages/SettingsPage.tsx`, `app/dependencies.ts`, `app/SectionContent.tsx` |
| F-label | `ui-impl` (after F-settings, same owner) | `features/reviews/components/ReviewsTable.tsx`, `features/reviewDetail/components/ReviewHeader.tsx` (`Sample` label) |

**Step 2, sequential after B-sample-domain and B-sample-infra:** `src/sample/resolvers/{getSampleDataStatus,addSampleData,removeSampleData}.ts` and `src/app/resolvers.ts`. No changes to `manifest.yml` or scopes (no new API); `forge lint` must pass all the same.

Notes for `ui-impl`: the page calls a port, with no `invoke` in components; `cssMap` styles in the same `.tsx`; ADS components via the `ads` MCP; `getSampleDataStatus` loads when the section opens (heavy graph read), without blocking the rest of `Settings`; the button is disabled while `addSampleData` runs (avoids double sets from a double click); the warning appears only if `teams.length === 0`. UI texts: only those of D-07 (`Sample data`, `Add sample data`, `Remove sample data`, `Sample`); the rest are [D].

### 9.2 Tests (`__tests__` next to each service; `AGENTS.md` §7)

New, `src/sample/domain/services/__tests__`:
- `pickSampleRating`: with evidence it yields 1–5 and without it never 1 or 5; never depends on ids; with a fake `RandomSource` it covers the whole range.
- `buildSampleAnswers`: every 1 or 5 answer of a peer carries ≥ 1 evidence; a person with no evidence → all 2–4 and no evidence; no answers in the Open review.
- `composeSampleComment`: cites `key + title` when there is evidence; does not cite without evidence; no names; the service has no LLM dependency.
- `addSampleData`: calls `assignPeers` once; limit of 3 per reviewer and reason/fallback preserved (fixtures of `assignPeers`); manager `undefined`; Closed `CLOSED` with `SUBMITTED` assignments and Open `OPEN` with `NOT_STARTED`; period = last 90 days with a fake clock; `createdBy` = actor; `isSample` true on both; enqueues summaries only for the Closed one; if `insertSet` fails it calls `removeByIds` and returns `INTERNAL_ERROR`; if the signals fail it writes nothing; two calls generate different ids (new set, without reading what exists); team with < 4 → `VALIDATION_ERROR`.
- `gatherSampleEvidence`: uses only the Jira source and `filterByPeriod`; one person's failure does not bring down the rest; concurrency ≤ 8.
- `getSampleDataStatus`: filters teams < 4; with no teams → `teams: []`.
- `removeSampleData`: returns the count.
- Anonymity (mandatory): `JSON.stringify` of the three responses contains no `accountId` from the fixture nor `assignmentId` (`assertNoPeerAuthorLeak`).
- Infra `sqlSampleDataRepository`: number of `removeAll` statements fixed (9) with 1 or 100 samples; `insertSet` groups rows in batches ≤ 100 and does not launch statements in parallel; no empty `IN ()` in `removeByIds`.
- Resolvers: `FORBIDDEN` for an HR admin without `isJiraAdmin` and for a participant; `VALIDATION_ERROR` with an invalid payload; they never throw.
Isolation (one per row of section 4): `isReviewVisibleTo`; `sqlReviewRepository` with `NONE`/`ALL`/`OWNED_BY` (generated SQL); `loadCrossPeriodContext` and `getMyResults` do not see other people's samples; `buildMyAssignments`/`loadOpenAssignment` hide another person's sample and show one's own; `sqlPendingWorkRepository` (3 queries with the predicate); `sqlParticipantRoleRepository` (no role from participating only in other people's samples); Rovo `listVisibleReviews` without samples and `selectSuggestionTarget` only with one's own.
Frontend (if there is a test framework): `Sample` label; no-teams warning; button disabled during loading. Also verify by eye in the browser (CLAUDE.md).

## 10. Risks and open questions

### Risks
- **R1, the resolver's 25 s budget** [V `AGENTS.md` §5]: graph signals (up to 30 users, 2 pages per query) + evidence per person (up to 8 s each, concurrency 8) + writing. A consumer will not do because it has no `asUser`. Mitigations: run signals and evidence at the same time, cap `SAMPLE_MAX_PEOPLE`, deadlines per source. Measure in `david-dev` with a real team before fixing the cap.
- **R2, more samples = more queries in existing readers** (per-review pattern in `getMyResults`, `listVisibleReviews`, `loadCrossPeriodContext`, already noted in `docs/ARCHITECTURE.md`). The SQL filter (#1, #3) takes them out before the loop; the HR paths that use `ALL` see every sample. An uncapped `Add` accumulates them.
- **R3, anonymity in the sample Open review (D-03)**: only the person who loads really answers; the `x of 3` of that review (which HR sees in Open) changes only when that person answers, and anyone who knows who loaded the data can attribute the answer to a colleague. It is the same kind of inference by count already accepted in D-12, but here it is trivial. Options, undecided: accept (sample data, and whoever answers is whoever loads), hide progress in sample reviews, or pre-submit synthetic answers from the others in the Open review.
- **R4, issue titles**: they are read with the permissions of the person loading and stored; an HR admin without access to that project would see the title. D-07 accepts Jira only for this reason; the risk is smaller but it exists.
- **R5, orphaning**: a summary in flight that finishes after `Remove` may write a `person_summaries` row without a review (`saveSummary` does not check that it exists). Harmless; it only takes up rows.
- **R6, write window**: while `Add` writes, an HR admin who refreshes the list may see a half-written sample review. Mitigated by `reviews` first + compensation; not fully resolved.

### Questions to check in Confluence or with the user
1. **Empty manager "and HR can choose it later as in a normal review"**: [V] the manager is only chosen in Draft (D-04) and samples are never Draft. Is it accepted that it cannot be chosen, or are samples born in Draft?
2. **Texts**: names of the two reviews; warning when there is no team of 4+; label and help of the team selector; success and error messages of Add/Remove; a confirmation modal on `Remove`?; is the result of Add (counts) shown? Only `Sample data`, `Add sample data`, `Remove sample data` and `Sample` are in D-07.
3. **Comment templates**: the list of phrases per rating band and competency (the visible data of the demo).
4. **Review window** (`windowOpens/windowCloses`): D-07 only fixes the period. Does the sample Open review close on its own after `windowCloses` (D-02)? What deadline?
5. **Does the person loading have to belong to the chosen team?** If not, they have no tasks in the Open review. Are they added as a participant or warned?
6. **Size**: a cap on people (`SAMPLE_MAX_PEOPLE`) and on accumulated sets? Teams of more than 30 lose signals (gateway limit).
7. **Rovo**: "excludes" or "marks" (D-07 says "excludes or marks")? The plan proposes excluding from summaries and themes and allowing `suggest-evidence` for one's own tasks.
8. **Sample Open review with answers from others** (R3): accept, hide progress or pre-submit.
9. **`Sample` label**: also in My reviews, My results, the Insights page of a review and Rovo? D-07 says list and detail.
10. **Evidence failure** for a person: degrade to ratings 2–4 (proposed) or abort?
11. **`suggested_by_rovo` of the sample evidence**: proposed `false`.
12. **Weights of the rating distribution** and number of evidence items per answer (0–2): made up, with no backing.
13. **An HR admin with a saved group that does not include the person loading** does not see the samples in `Reviews`; is that enough or should the administrator be able to see them?
14. **New entity `src/sample/`**: confirm that hanging the use case off `review/` is not preferred.
15. **Install event**: the conclusion (no, button only) rests on local types and earlier spikes; the behavior of the lifecycle event with `asUser(id)` has not been checked against the Forge documentation.

## 11. User answers (2026-12-08) and changes to the plan

Recorded in `docs/DECISIONS.md` (D-07, points 5–12, and the D-06 note of 2026-12-08). They take precedence over what came earlier in this plan:

- **Manager:** empty and not editable (question 1).
- **Team:** any real team of 4 or more. If the person loading is not a member, they are added as a participant only in those two reviews (participant with the `team_id` of the chosen team). No team or group is created (question 5). `getSampleDataStatus` lists all teams of 4+, not only the loader's.
- **Open review window:** `windowOpens` = day of loading, `windowCloses` = +30 days; it closes on its own (question 4). Closed: window within the period, already closed.
- **Rovo:** yes to the per-person summary and the themes of the sample Closed review; the Rovo agent excludes sample reviews; `suggest-evidence` works on one's own tasks (question 7).
- **R3 / question 8:** accepted; no changes.
- **`Sample` label** (question 9): list, detail, My reviews card, My results row and a person's answers page. Extend row 19 of the isolation table.
- **Access** (question 13): no new rule. **Contract change in `identity` (D-06):** multiple HR admin selector with the fixed option "Jira administrators" (`ADMINISTER` permission) checked by default, plus Jira groups. `isHrAdmin` = meets any of the checked options. Config: replace `hr-group` (string) with a list; migrate the stored value (single group → `[group]`, without the fixed option; no value → only the fixed option). `AppSettings.hrGroup` → `hrGroups: string[]` + `includeJiraAdmins: boolean` (or equivalent). Review `guardHrAdmin`, `guardInsightViewer`, `resolveActionViewer`, `saveHrGroup`, `getSettings` and the `Settings` screen. It goes in wave 1, in parallel with the samples migration (different files).
- **Decided with no functional change:** `suggested_by_rovo = false` (question 11); evidence failure → ratings 2–4 (question 10); `src/sample/` (question 14); cap on people after measuring in `david-dev` (question 6). Rating weights (question 12): without evidence 2 → 20%, 3 → 45%, 4 → 35%; with evidence 1 → 5%, 2 → 15%, 3 → 35%, 4 → 30%, 5 → 15%.
- **Install:** button only (point 8).

## 12. Draft of texts and templates (PENDING USER REVIEW)

UI texts (English). Those marked with ✔ are already approved in D-07.

| Place | Text |
| --- | --- |
| Section title ✔ | `Sample data` |
| Section description | `Load two example reviews built from a real team and its Jira work in the last 90 days, so you can explore Insights, answers and summaries. Ratings and comments are made up and marked as Sample. Nothing is sent to anyone.` |
| Team selector, label | `Team` |
| Team selector, help | `Teams with 4 or more people. If you are not in the team, you are added to the sample reviews so you can try the review form.` |
| Button ✔ | `Add sample data` |
| Warning when there is no team of 4+ | `Sample data needs a team with at least 4 people. Create one in Teams and come back.` |
| Success on add | `Sample data added: 2 reviews with {n} people. Find them in Reviews and My reviews.` |
| Warning if the person loading is not an HR admin | `Only HR admins see sample reviews in Reviews and Insights. You can still answer yours in My reviews.` |
| Error on add | `Sample data couldn't be added. Nothing was saved. Try again.` |
| Button ✔ | `Remove sample data` |
| `Remove` modal, title | `Remove all sample data?` |
| `Remove` modal, body | `This deletes every sample review, with its answers and summaries. Real reviews are not affected.` |
| `Remove` modal, buttons | `Remove` · `Cancel` |
| Success on delete | `Sample data removed.` |
| Error on delete | `Sample data couldn't be removed. Try again.` |
| Label ✔ | `Sample` |
| Closed review, name | `Sample – {Team} – Last quarter` |
| Open review, name | `Sample – {Team} – In progress` |
| Fixed option of the HR selector (D-06) | `Jira administrators` |
| HR selector label (D-06) | `HR admin groups` (today `HR admin group`) |

Comment templates (no LLM). `{issue}` = `KEY title` truncated; `{competency}` in lowercase. Ratings 1 and 5 always carry evidence.

| Rating | With evidence | Without evidence |
| --- | --- | --- |
| 5 | `Drove {issue} through to done and raised the bar for the team on {competency}.` · `{issue} is a clear example of outstanding {competency}.` | — |
| 4 | `Solid {competency} on {issue}; delivered without needing reminders.` · `Handled {issue} well and kept others in the loop.` | `Consistently strong {competency} this period.` |
| 3 | `Did what was expected on {issue}.` · `{issue} was delivered as planned; steady {competency}.` | `Meets expectations on {competency}.` |
| 2 | `{issue} took longer than expected; more {competency} would help.` · `Needed support to move {issue} forward.` | `Room to grow on {competency}; worth agreeing concrete goals.` |
| 1 | `{issue} stalled for long periods; {competency} needs clear improvement.` | — |

## 13. Four sample Closed reviews (D-07 point 14)

Author: `architect`, 2026-12-08. Basis: `docs/DECISIONS.md`, D-07 point 14. **Replaces**: section 0 ("two reviews"), 3.3 (a single Closed review), 3.7 (table of two reviews), row 4 of section 4 ("`loadCrossPeriodContext` → `NONE`") and the text "2 per set" of `SampleDataStatusResponse`. Everything else in the plan remains in force. Legend as in the header: [V] verified in code, [P] proposal, [D] question. No product code has been written.

### 13.0 Summary

- `Add` creates 5 reviews: 4 Closed (period index `k` = 0..3, 0 = the most recent) and today's Open one, unchanged.
- A single signals read (`assignPeers`, last 90 days, as today) and **a single evidence read per person over the entire ~363 days**, distributed in memory by period (same read cost as today; see 13.5).
- The Closed reviews enter general Insights (`loadCrossPeriodContext` becomes `ALL`); still out: managed reviews, the Rovo agent, other people's My results/My reviews, closed-review notices (13.4).
- Ratings: distribution per period with a rising trend (13.3). AI does not score; no AI in ratings or comments.
- It fits in the resolver (25 s) with a cap on people; it is not moved to the queue (13.5).

### 13.1 Names of the 4 Closed reviews (draft, pending user approval)

| `k` | Period (today = loading day) | Name |
| --- | --- | --- |
| 0 | `today−90 … today` | `Sample – {Team} – Last quarter` (same as today) |
| 1 | `today−181 … today−91` | `Sample – {Team} – 2 quarters ago` |
| 2 | `today−272 … today−182` | `Sample – {Team} – 3 quarters ago` |
| 3 | `today−363 … today−273` | `Sample – {Team} – 4 quarters ago` |
| Open | `today−90 … today` (same as today) | `Sample – {Team} – In progress` (same as today) |

Why "quarters ago" and not `Q1 2026`: the periods are rolling 90-day windows from the loading day, not calendar quarters; a `Q3` label would be false. Two sets loaded on the same day repeat a name: `reviewHeaders` (`static/frontend/src/features/crossPeriod/utils/format.ts`) [V] already adds the period and an ordinal when names are repeated.

### 13.2 Dates: period, window, `closedAt` and order in general Insights

How general Insights chooses and orders [V `selectCrossPeriodReviews.ts:14-30`, `loadCrossPeriodContext.ts:90-129`]:
- Only `status = CLOSED`, with ≥ 1 `SUBMITTED` assignment (`listReviewIdsWithSubmissions`) and ≥ 1 person within the viewer's scope; minimum 2 reviews (`MIN_REVIEWS`).
- Ascending order by `periodTo`, then `periodFrom`, then `closedAt`, then `id`. **`closedAt` only breaks ties**; `periodTo` rules.
- `Last 3 reviews` = the last 3 of that list; `Last 2 years` = `dayOf(periodTo) >= today − 2 years`. All 4 sample reviews fall within it (the oldest ends at `today−273`).
- The figures of each review require ≥ 3 people and 3 of 3 peers (D-03); the sample ones meet this if the team gives 3 peers to ≥ 3 people.

Proposal [P] (constants in `sampleConstants.ts`):

```ts
export const SAMPLE_CLOSED_REVIEWS = 4;
export const SAMPLE_PERIOD_DAYS = 90;          // periodFrom = periodTo - 90 d (as today)
export const SAMPLE_PERIOD_STRIDE_DAYS = 91;   // periodTo(k) = today - 91 * k; no shared day
```
- `periodTo(k) = today − 91·k`, `periodFrom(k) = periodTo(k) − 90`. Contiguous and non-overlapping (period `k+1` ends the day before `k` starts). They span ~363 days. [minor D] the user said "90–180, 180–270…": with a stride of 90 the boundary day would be repeated in two periods and its evidence could appear in both; with 91 it does not. Confirm.
- Window of each Closed review, as today but relative to its `periodTo(k)`: `windowOpens = periodTo(k) − 14`, `windowCloses = periodTo(k) − 7`, `launchedAt = windowOpens`. Within the period and already closed.
- `closedAt = now` **for all four** [P]. Reasons: (1) it does not change the order (`periodTo` rules); (2) the hourly sweep `listRecentlyClosedReviews` only retries summaries of reviews closed in the last 24 h [V `listRecentlyClosedReviews.ts:4-16`], so a delayed `closedAt` would leave the 3 old ones without retry; (3) no screen shows `closedAt` [V grep: only the `ORDER BY` of notices, which already exclude samples]. Alternative: `closedAt = windowCloses(k)` (more realistic, without sweep retry). [minor D]
- Open: unchanged (period `today−90…today`, window `today…today+30`). It shares its period with Closed `k=0` and does not count as a period (it is not Closed). See question 3 about its automatic closing.
- `answers.updated_at` of each Closed review = `windowCloses(k)` at 12:00 UTC, the same for all answers of that review (nothing is ordered by reviewer, D-03).

### 13.3 Rating variation across periods (template, no AI)

Rule that does not change [V `pickSampleRating.ts`, `buildSampleAnswers.ts`]: with evidence available the range is 1–5, without it 2–4; every rating 1 or 5 attaches ≥ 1 evidence (peers and self in the sample); the others 0–2. Ratings come only from the `RandomSource` (not from ids, signals or collaboration score). "Deterministic" here = the **distribution** is a constant per period; the draws are cryptographic as today (tests use `cyclingRandom`).

Model [P]: one profile per period, index `k` (0 = most recent). All numbers are made up and declared as such; the user can adjust them. Weights in %, summing to 100.

| `k` | Peers with evidence (1,2,3,4,5) → mean | Peers without evidence (2,3,4) → mean | `selfLiftPercent` | `evidenceAttachPercent` |
| --- | --- | --- | --- | --- |
| 0 | 2, 8, 25, 40, 25 → 3.78 | 10, 40, 50 → 3.40 | 10 | 70 |
| 1 | 3, 14, 34, 36, 13 → 3.42 | 15, 45, 40 → 3.25 | 25 | 55 |
| 2 | 4, 17, 37, 31, 11 → 3.28 | 20, 45, 35 → 3.15 | 40 | 40 |
| 3 | 5, 20, 40, 25, 10 → 3.15 | 25, 50, 25 → 3.00 | 55 | 30 |

- **Peer mean** rises from ~3.1 to ~3.6 over the year (peer average KPI and per-competency lines).
- **Largest jump between `k=0` and `k=1`** on purpose: the general Insights themes compare only the last two reviews (`getCrossPeriodThemes.ts:15`, `REVIEWS_COMPARED = 2`); the comment depends on the rating band, so changing the band mix between those two makes the LLM see themes that rise or fall. With a small jump they would all come out `stable`.
- **Self–Peers gap**: the Self rating is drawn like the peers' and, with probability `selfLiftPercent`, goes up 1 point (cap 4 without evidence; 5 only with evidence). Expected gap ≈ +0.10 (recent) … +0.55 (oldest): the gap closes over time. Calculated in the backend (`aggregateAcrossReviews.gapOf`), unchanged.
- **% with evidence**: `evidenceAttachPercent` is the probability of attaching 1..2 evidence items to a NON-extreme answer when the person has evidence; 1s and 5s always have ≥ 1. It rises from ~30% to ~70%. It replaces the current `random.nextInt(room + 1)`.
- **Per competency** (Execution, Delivery, Collaboration, Communication, Ownership; `QUESTION_TEMPLATE` D-09): effective profile = `clamp(k + SAMPLE_COMPETENCY_PERIOD_OFFSET[order − 1], 0, 3)` with `[0, 0, +1, −1, 0]`: Collaboration improves later and Communication already starts high; this way the lines do not come out parallel.
- **Completeness**: 100% in all four (everything `SUBMITTED`). Missing answers are not simulated (it would change the 3-of-3 eligibility).
- **Reality tail**: the evidence is real. If the site has no issues for that person in an old period, that period comes out with ratings 2–4, no evidence and 0% evidence (nothing is invented; see question 1).

Types and signatures:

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
// Replaces RATING_WEIGHTS_WITH(OUT)_EVIDENCE (deleted).

// pickSampleRating.ts
export const pickSampleRating: (
  hasEvidence: boolean,
  random: RandomSource,
  options: { readonly periodIndex: number; readonly competencyOrder: number; readonly isSelf: boolean },
) => Rating;

// buildSampleAnswers.ts: adds periodIndex and updatedAt per review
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
) => SampleAnswers; // called 4 times, once per Closed review
```

### 13.4 Where samples were excluded and what changes

**Changes (general Insights):**

| # | Place | Today [V] | Change |
| --- | --- | --- | --- |
| 1 | `src/insight/domain/services/loadCrossPeriodContext.ts:90` (used by `getCrossPeriodInsights` and `getCrossPeriodThemes`) | `listReviewsByStatus('CLOSED', { kind: 'NONE' })` | `{ kind: 'ALL' }`. Defense added: after the `status === 'CLOSED'` filter, discard `review.isSample === true` if `!input.viewer.isHrAdmin`. Today a manager already loses them in `scopeReviews` (samples have no manager, `resolveInsightScope.ts:11-14`), but the explicit rule avoids depending on that. |
| 2 | `src/insight/domain/services/aggregateAcrossReviews.ts:214-219` (`reviews`) | `{ reviewId, reviewName, periodFrom, periodTo }` | add `...(review.isSample ? { isSample: true } : {})` |
| 3 | `src/shared/types/crossPeriod.ts:26-31` `CrossPeriodReviewView` | no marker | `readonly isSample?: boolean;` (marker of the review, identifies no one; D-03 intact) |
| 4 | `static/frontend/src/features/crossPeriod/components/EvidenceTrend.tsx:~67` (table `Ratings with evidence by review`) | only `reviewName` | `{review.isSample && <SampleLabel />}` next to the name. Axis labels and chart legends are plain text: there the `Sample –` prefix of the name applies [D 6]. |
| 5 | `src/insight/domain/services/__tests__/crossPeriodInsights.test.ts:244-247` | requires `NONE` | change to `ALL` (see 13.7) |
| 6 | `docs/ARCHITECTURE.md` ("Pending review" note on `loadCrossPeriodContext`) and DECISIONS D-07 ("Design proposal": "outside general Insights", "Two reviews", lines 229 and 231) | old text | note "replaced by point 14" |

**Changes for performance (per-element queries, mandatory in this slice):** `loadCrossPeriodContext.ts` does a `Promise.all` per review in `scopeReviews` (line 49, `listParticipants`) and in `slices` (line 131, `listQuestions` + `loadReviewData` with ~3 queries each). Each `Add` adds 4 Closed reviews visible to HR and `Add` always adds new sets, so the peak grows without limit: with 3 sets and a couple of real reviews that is ~14 reviews × (1 + 4) simultaneous queries, exactly the pattern that gave `CONNECTION_QUEUE_LIMIT_REACHED` (`docs/ARCHITECTURE.md` "Queries per invocation", which already lists this file as pending). Change [P]: run both loops **in series or in batches of 3** (helper `mapInChunks(items, size, fn)` in `src/insight/domain/services/`, without changing ports). The global calls already use `IN`: `listReviewIdsWithSubmissions`. Same change for `getMyResults.ts:48-53` (`Promise.all` per review + `isMyClosedReview` + `loadReviewData`: the person loading now sees 4 more rows per set). A port with `IN (...)`/`GROUP BY` (`listParticipantsByReview(ids)`) would be better but touches insight ports and adapters; [D 7].

**Remain excluded / filtered (no change):**

| Place | What it does |
| --- | --- |
| `src/insight/infrastructure/sqlInsightReviewRepository.ts:31` `listReviewsManagedBy` → `NONE` | Managed reviews / `Reviews with your team`: samples have no manager (D-07 point 5). |
| `src/rovo/resolvers/listVisibleReviews.ts:20-21` → `NONE` | The Rovo agent excludes the sample ones (D-07 point 7). |
| `src/insight/domain/services/getMyResults.ts:44-47` → `OWNED_BY` | Other people's My results: only the person who loaded sees their own (point 10). |
| `src/insight/domain/services/getMyResultDetail.ts:31` and `isReviewVisibleTo.ts` | Detail by id hidden from third parties (`NOT_FOUND`). |
| `src/answer/domain/services/buildMyAssignments.ts:89`, `loadOpenAssignment.ts:30`, `src/rovo/domain/services/selectSuggestionTarget.ts:53` | My reviews, form and `suggest-evidence`: only the loader. |
| `src/answer/infrastructure/sqlPendingWorkRepository.ts:17,20,30` | Counter and closed-review notices: no other people's samples. The Closed reviews are all `SUBMITTED`, so nobody receives a notice. |
| `src/identity/infrastructure/sqlParticipantRoleRepository.ts:9,14` | A team member does not gain `My reviews`/`My results` from another person's sample. |
| `closeExpiredReviews.ts:15`, `listRecentlyClosedReviews.ts:13`, `listReviews.ts:29` → `ALL` | Automatic closing, summary sweep and HR list cover samples. |

Insights per review (`loadInsightContext`, `getInsights`, `getPersonAnswers`): no change; HR opens any sample by id.

**D-03 (not changed, and reinforced):** the 5 reviews use the same pairs (a single signals read). If the labels were copied too, `Peer A` would be the same account in all 4 Closed reviews and HR could cross-reference them. For that reason `cloneSampleAssignments` **redistributes A/B/C labels at random, per review and per reviewee** (`shuffleItems` with `RandomSource`, like `assignPeers` lines ~119-130). Mandatory test (13.7). No new DTO carries `accountId`; `CrossPeriodReviewView.isSample` is a boolean of the review.

### 13.5 Cost and time

Today (measured): Add ≈ 8 s with 4 people, 5.5 s with 8 people; resolver limit 25 s [V `AGENTS.md` §5]. What follows is an **estimate, not a measurement**.

| Piece | Today | New | Δ |
| --- | --- | --- | --- |
| TWG signals (`assignPeers`) | 1 read, in parallel with evidence | same (period `k=0`) | 0 |
| Jira evidence | 1 call per person (2 paginated TWG queries + 1 work query + up to 30 issues × comments, concurrency 8, 8 s per person) | **1 call per person with `periodFrom = periodFrom(3)` and `periodTo = today`**, `limit` 100; then `filterEvidenceByPeriod` per period and a cap of 10 per person and period, in memory | ≈ 0 in number of calls; longer `since` comments window (P364D): +0.5–1.5 s, bounded by the 6.5 s for comments and 8 s per person |
| SQL writes (batches of 100, in series) | ~9 statements | N=4: ~16; N=8: ~20–28; N=12: ~30–40 | +0.8 s (N=4), +1.5–3 s (N=8) |
| Enqueue summaries | 1 review × ~6 queries + 1 `push` | 4 reviews, **in series**, ~6 queries + 1 `push` each | +1–1.5 s |
| Estimated total | 8 s (N=4), 5.5 s (N=8) | **≈ 10–11 s (N=4), 8–11 s (N=8), 12–15 s (N=12), 18–22 s (N=20)** | |

Number of rows with N people (+ the loader if not a member): assignments ≈ 4N per review (1 Self + up to 3 peers) × 5 reviews; answers = assignments of the 4 Closed reviews × 5 questions = 80N (≤ 4×20N); evidence ≤ 2 per answer (in practice ~0.7–1 per answer). N=8: ~640 answers ≈ 7 batches, ≤ 1280 evidence items ≈ ≤ 13 batches.

Decision [P]:
1. **It stays in the resolver.** A consumer has no `asUser()` (R1 of section 10: without it there is no `requestTeamworkGraph`), and carrying the already-built set (≈ 1000–2500 rows) through queue events exceeds a reasonable event size and complicates compensation. What can be asynchronous already is: the summaries (consumer `fairview-summary-consumer`, `summaryConsumer.ts`, `timeoutSeconds: 120`, concurrency 2).
2. **Cap on people `SAMPLE_MAX_PEOPLE`** (open in D-07: "after measuring in `david-dev`"). With these estimates I propose `12` provisionally and measuring with 4, 8, 12 and 20 people before fixing it. Decision rule: if N=12 exceeds 18 s measured, lower the cap; do **not** split `Add` into two calls or move writes to the queue.
3. **Budget for enqueueing.** `addSampleData` measures elapsed time with the injected `Clock`; if 20 s pass before enqueueing the summaries of a review, it stops enqueueing and still returns `ok` (the missing ones are picked up by the hourly sweep, possible because `closedAt = now`, 13.2). Constant `SAMPLE_ENQUEUE_DEADLINE_MS = 20_000`. Enqueueing always in series, each review in its own `try/catch` (as today).
4. No `Promise.all` per element over SQL; reads to Jira/TWG keep using `mapWithConcurrency(8)`. Writes remain batches of 100 in series, table by table, `reviews` first (5 rows, 1 batch) so that `removeByIds` always finds the 5 ids.
5. Rovo summaries: ×4 jobs (N eligible people per review). With N=8 that is ~32 LLM jobs, at concurrency 2: on the order of minutes in the background; the UI already treats the summary as "generating". The per-review themes are generated on the first visit (D-16 revised) and those of general Insights (last 2) on the first visit to that screen, with one LLM call in that resolver and a cache by reviews and people; no changes.
6. `Remove`: stays with the 9 fixed statements [V `sqlSampleDataRepository.ts:22-36`]. The `cross_period_themes` table is not cleaned: its key is a hash of `reviewId`+people, without `review_id`; the rows of a deleted set are left orphaned and are never read (only JSON of titles, no personal data). Emptying it entirely would destroy the cache of real reviews. [D 4]

Read risk (simultaneous queries): see 13.4, performance change.

### 13.6 Texts that change

**`Review rules` (D-11), reviewed row by row:** no statement becomes false; there is no need to change `reviewRulesTopics.ts` or to ask for approval.
- Assignment, limit of 3, `Peer A/B/C`, 3/3 threshold, 3 people per team/project, evidence 1/5, Rovo, statuses, closing and manager: they hold the same; the sample Closed reviews use the real algorithm and the same rules.
- "Peer A, B and C, never with a name": still true; the labels are redistributed per review (13.4).
- "Team and project figures need at least 3 people": still true in general Insights (the figures of each review require 3).
- "Reviews go from Draft to Open to Closed": same as with a single sample Closed review (they are born without going through Draft; already noted in section 7).
- The D-11 text that does need to be recorded in DECISIONS when implementing: "reviewed on 2026-12-08, no changes due to D-07 point 14".

**`Sample data` section** (`static/frontend/src/features/settings/components/SampleDataSection.tsx:32-36`, `useSampleData.ts:59`), draft for approval:

| Place | Today | Draft |
| --- | --- | --- |
| Description | `Load two example reviews built from a real team and its Jira work in the last 90 days, so you can explore Insights, answers and summaries. Ratings and comments are made up and marked as Sample. Nothing is sent to anyone.` | `Load five example reviews built from a real team and its Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone.` |
| Success on add | `Sample data added: {n} reviews with {m} people. Find them in Reviews and My reviews.` | no change (`reviewsCreated` becomes 5; the text is already dynamic) |
| Warning for a non-HR admin | `Only HR admins see sample reviews in Reviews and Insights. You can still answer yours in My reviews.` | no change (still true) |
| `Remove` modal | `This deletes every sample review, with its answers and summaries. Real reviews are not affected.` | no change |
| Optional notice after `Add` [D 5] | — | `Summaries are generated in the background and can take a few minutes.` |

Selector help (`Teams with {n} or more people...`): no change.

### 13.7 Tests

Update:
- `addSampleData.test.ts`: 5 reviews (4 `CLOSED` + 1 `OPEN`), `reviewsCreated: 5`, names from 13.1, periods from 13.2 with a fake clock (`NOW`) contiguous and non-overlapping, windows, `closedAt = now`, `isSample` and `createdBy` on all 5; `assignPeers` is called once; `findCollaborators` once; evidence: one search per person (not per period); `insertSet` receives answers only from the 4 Closed reviews; if `insertSet` fails, `removeByIds` receives the 5 ids; enqueues summaries of the 4 Closed reviews and not of the Open one; without budget (`clock` advances > 20 s) it stops enqueueing and returns `ok`.
- `pickSampleRating.test.ts` (new signature): without evidence never 1 or 5 at any `k`, even with `selfLift`; with a forced `random`, the mean grows from `k=3` to `k=0`; `competencyOrder` applies the offset and does `clamp`; does not depend on ids.
- `buildSampleAnswers.test.ts`: every 1 or 5 carries ≥ 1 evidence at each `periodIndex`; a person without evidence in a period → 2–4 and no evidence only in that period; `evidenceAttachPercent` respected with a forced `random`; a single `updatedAt` per review.
- `gatherSampleEvidence.test.ts`: one call per person with the full range; new test of `splitEvidenceByPeriod`: each candidate only in the periods where it has activity, cap 10, an empty period does not affect the others.
- `sqlSampleDataRepository.test.ts`: with 5 reviews, `reviews` in a single batch and first; batches ≤ 100 and in series; `removeByIds` with 5 ids generates `IN (?,?,?,?,?)` with the parameters copied for each subquery and no empty `IN ()`; `removeAll` stays at 9 statements.
- `sampleStatusAndRemove.test.ts` and `sampleDataEntryPoints.test.ts`: `sampleReviewCount` counts 5 per set; `assertNoPeerAuthorLeak` over the three responses.
- `crossPeriodInsights.test.ts:244-247`: now asks for `ALL` and a sample enters `reviews` with `isSample: true`.
- `crossPeriodThemes.test.ts`: with two Closed samples and ≥ 3 people with comments there are themes; the LLM is called once and saved with the key of the two `reviewId`s.
- `sampleFakes.ts` (fixtures): `NOW`, periods, `jiraSource` that returns activity in several periods.
- Frontend: text of the description and of `SampleLabel` in `EvidenceTrend` (if there is a test framework); check in the browser with `david-dev`.

New (new rules, AGENTS.md §7):
- `cloneSampleAssignments.test.ts`: same pairs and reasons in the 5 reviews, new ids, 4 Closed `SUBMITTED` and Open `NOT_STARTED`; **labels redistributed per review and per reviewee**: with a different fake `RandomSource` per call, the `reviewer → label` map differs between two reviews and each reviewee still has A/B/C without repeats and without gaps.
- `buildSampleReviews.test.ts`: dates, names and windows of the 5 reviews; `periodFrom(k) − periodTo(k+1) = 1 day`.
- `loadCrossPeriodContext` (in `crossPeriodInsights.test.ts` or a new file `crossPeriodSamples.test.ts`): (a) an HR admin sees the Closed samples ordered by `periodTo` among real ones; (b) a manager without reports in the sample does not see them and does not receive `FORBIDDEN` if they have other reviews; (c) a non-HR viewer with a sample among the reviews returned by the repository does not receive it (explicit defense); (d) `Last 3 reviews` returns the 3 most recent and `Last 2 years` the 4; (e) a Closed sample without answers is omitted; (f) the `scopeReviews` and `slices` loops do not launch more than 3 queries at once (`mapInChunks`).
- `mapInChunks.test.ts`: order preserved, batch size, errors propagate.
- `aggregateAcrossReviews` / `crossPeriodInsights.test.ts`: `reviews[i].isSample` only on samples.
- Anonymity: `JSON.stringify` of `CrossPeriodInsightsView` with samples contains no `accountId` or `assignmentId` from the fixture nor peer labels.

### 13.8 File split (no overlaps)

**Step 0, sequential, `domain-impl` (fixes the contract, 3 files):** `src/shared/types/crossPeriod.ts` (`isSample?`), comments of `src/shared/types/sampleData.ts` (5 reviews per set), `src/sample/domain/ports.ts` (comment of `SampleDataSet`). With that `ui-impl` can start.

**Step 1, in parallel:**

| Task | Owner | Files |
| --- | --- | --- |
| B-sample-domain | `domain-impl` A | `src/sample/domain/sampleConstants.ts`, `services/{buildSampleReviews,cloneSampleAssignments,pickSampleRating,buildSampleAnswers,gatherSampleEvidence,addSampleData}.ts`, new `services/splitEvidenceByPeriod.ts`, `__fixtures__/sampleFakes.ts` and all the `__tests__` of `src/sample/domain/services/` |
| B-sample-infra | `domain-impl` B | `src/sample/infrastructure/__tests__/sqlSampleDataRepository.test.ts` (+ minimal changes in `sqlSampleDataRepository.ts` only if a test requires it; batches and `removeByIds` already work for 5 reviews) |
| B-insight-general | `domain-impl` C | `src/insight/domain/services/{loadCrossPeriodContext,aggregateAcrossReviews,getMyResults}.ts`, new `mapInChunks.ts`, `__fixtures__/crossPeriodFakes.ts`, `__tests__/{crossPeriodInsights,crossPeriodThemes,myResults}.test.ts`, new `crossPeriodSamples.test.ts`, `mapInChunks.test.ts` |
| F-sample-ui | `ui-impl` | `static/frontend/src/features/settings/components/SampleDataSection.tsx` (description), `features/crossPeriod/components/EvidenceTrend.tsx` (`SampleLabel`) |

**Step 2 (docs, `domain-impl` C when done):** `docs/DECISIONS.md` (note in D-07 lines 229/231 that point 14 replaces them; D-11 "reviewed with no changes"), `docs/ARCHITECTURE.md` (remove `loadCrossPeriodContext` and `getMyResults` from "Pending review" if `mapInChunks` is applied), `docs/DEMO.md`, `docs/SEED_DATA.md`, `src/README.md`. No changes to `manifest.yml`, scopes or resolvers (`addSampleData`, `getSampleDataStatus` and `removeSampleData` do not change signature). `forge lint` must pass all the same.

Verification order: `npm run validate`, `forge lint`, and in `david-dev` (tunnel active): `Add` with 4, 8, 12 and 20 people measuring the time; open general Insights with `Last 3 reviews` and `Last 2 years`; check `Sample`, trends and that Rovo does not list the sample ones.

### 13.9 Open questions (not decided)

1. **Age of the Jira data.** The evidence is real; if the test site only has issues from the last few weeks, periods `k ≥ 1` will come out without evidence (ratings 2–4, 0% evidence) and the `Ratings with evidence` KPI will be flat or only have the last period. Is this accepted, or is another source preferred for old periods? (It is not proposed to invent evidence: D-07 wants it real.)
2. **91-day stride** versus 90 (13.2) and **`closedAt = now`** versus `windowCloses` (without hourly sweep retry).
3. **Open review that closes on its own (+30 days, D-07 point 8).** If the person loading answered any task, that review becomes Closed with the same `periodTo` as `k=0`, enters general Insights as a fifth "most recent" column (tie broken by `closedAt`) with fewer than 3 of 3: its KPIs come out `null` and `completion` low, and the "last review" KPIs would stop being shown. Without answers it is omitted on its own. Is this accepted, is the Open review's period shifted, or are Closed samples with fewer than 3 of 3 excluded from the general view?
4. **Orphaned `cross_period_themes` after `Remove`:** left as is (13.5.6). Agreed?
5. **Summaries notice** after `Add` (text in 13.6) and whether it should be shown.
6. **`Sample` label in general Insights charts.** D-07 point 10 asks for the label "everywhere a sample review appears". In the `EvidenceTrend` table the `Lozenge` fits; in chart axes and legends (`CompetencyTrend`, `TeamTrend`, KPIs) there is only text, and it relies on the `Sample –` prefix of the name. Is that enough?
7. **Per-element queries in `loadCrossPeriodContext` and `getMyResults`:** the plan proposes `mapInChunks` (without touching ports). Or does the user prefer the port with `IN (...)`, more correct but with more files?
8. **`SAMPLE_MAX_PEOPLE`:** 12 provisional (13.5); the D-07 decision is to fix it after measuring.
9. **Names of the Closed reviews** (13.1) and **`Sample data` description** (13.6): draft for approval.
10. **Rating profiles** (13.3): made-up numbers (peer mean ~3.1 → ~3.6 and a Self–Peers gap that closes); the user can ask for another shape (e.g. a decline or an intermediate dip).

Contradictions with DECISIONS.md: none new. Some old texts remain that point 14 replaces (lines 229 and 231 of DECISIONS.md and row 4 of section 4 of this plan); the implementer must note them, not ignore them.

## 14. More eye-catching sample data (D-07 point 15)

Author: `architect`, 2026-12-08. Basis: `docs/DECISIONS.md` D-07 point 15, wireframe `docs/wireframes/v2/06-insights-across-reviews.png`, code in `src/sample`, `src/insight`, `src/rovo/infrastructure/jira*.ts` and `static/frontend/src/features/{crossPeriod,settings}`. Legend: [V] verified in code, [P] proposal, [D] question (14.9). No product code. Replaces 13.5 (evidence reading), `teamId` with `teamIds` (14.5) and the `Sample` label of `EvidenceTrend` (14.3).

### 14.0 Summary

- Evidence: the sample's own TWG reader that exhausts pagination once per person, keeps all dates and distributes by period in memory with its own quota per period. It deviates from the literal "one read per period" (question 1).
- Labels: the backend computes `periodLabel` and `periodShortLabel` per review in the general Insights DTO.
- Notice `Includes sample data. Remove it in Settings.` with a view flag `includesSampleData`.
- Stories: an in-memory plan per person, team and project, random per `Add`; it only shifts template ratings and chooses comment templates. It is not persisted and does not appear in any DTO.
- Up to 3 teams per `Add` (`teamIds[]`), provisional total cap of 12 people.

### 14.1 Evidence per period, Teamwork Graph only, Jira only

**Today [V].** `gatherSampleEvidence.ts` calls `searchEvidenceSources` with `[jiraEvidenceSource]` once per person over `periodFrom(3)…today`, `limit` 100, `timeoutMs` 8000, concurrency 8; `splitEvidenceByPeriod` distributes. The source is that of `suggest-evidence` (`src/rovo/infrastructure/jiraEvidenceSource.ts`), with `asUser`:
1. `atlassianUserAssignedJiraWorkItems` and `atlassianUserReportedJiraWorkItems` (25 per page, in parallel).
2. `jiraCommentActivity.listCommentedIssues`: `atlassianUserWorkQuery` (repeats elements) + `jiraWorkItemComments(id, since)` per issue, max 30, concurrency 8, 2 pages, 6.5 s deadline.
3. `selectCandidates`: dedupe by URL, filters by period and trims to `limit` by recency.

**Why old periods come out empty [P, not measured].** (a) `listNodes` cuts off at 5 s / 10 pages and leaves `Teamwork Graph list truncated: <field>` [V `shared/infrastructure/teamworkGraph.ts`]; (b) comments only on 30 issues; (c) global trim to 100 by recency; (d) the 8 s `timeoutMs` discards everything read for the person (`null` = "no evidence"); (e) TWG only gives `createdAt` and `resolvedAt` [V `block2.md`].

**Jira relations in the graph [V].** Already used: assigned, reported (= created by the person), `atlassianUserWorkQuery` (also brings issues where the person commented even if another person reported them, confirmed 2026-11-29) and `jiraWorkItemComments` (`author`, `createdAt`). Scopes present in `manifest.yml`: `read:graph:issue:jira`, `read:graph:issue-comment:jira`, `read:graph:user:atlassian`. **"Created" and "commented" are already covered; there is no other verified Jira relation in the repo or in `docs/`. No new scopes.** Field names are not invented: any other relation is checked beforehand by introspection in `david-dev` (spike, question 2).

**Design [P].** New port in `src/sample/domain/ports.ts`:

```ts
/** Jira activity of one person over the whole span of a set, as the loader. Never an LLM. */
export interface SampleEvidenceReader {
  /**
   * Work items with activity of `subjectAccountId` between `from` and `to`: assigned, reported
   * (created) and commented. Each candidate carries EVERY activity date found (creation,
   * resolution, own comments). Deduplicated by issue. At `deadlineMs` it returns what it has;
   * it rejects only if nothing could be read.
   */
  readActivity(input: {
    readonly subjectAccountId: string;
    readonly from: IsoDateTime;
    readonly to: IsoDateTime;
    readonly deadlineMs: number;
  }): Promise<readonly EvidenceCandidate[]>;
}
```

- Adapter `src/sample/infrastructure/twgJiraActivityReader.ts`: the three lists in parallel, paginating until exhausted (`SAMPLE_ACTIVITY_MAX_PAGES = 12` per list, own deadline); then comments with **one call per issue** (`since` up to `periodFrom(3)`, not one per period), first the issues that only come from `atlassianUserWorkQuery`, up to `SAMPLE_COMMENT_ISSUES_PER_PERSON = 40`; only the person's comments; only `JiraWorkItem`. No JQL or REST.
- Compatible shared changes: `listNodes` accepts an optional `budgetMs` (today a fixed 5 s) in `shared/infrastructure/teamworkGraph.ts`; `jiraCommentActivity.ts` exports what the adapter reuses. `suggest-evidence` does not change.
- `gatherSampleEvidence.ts` uses `SampleEvidenceReader`: one call per person, concurrency `SAMPLE_EVIDENCE_CONCURRENCY`, deadline per person (10 s) and for the phase (`SAMPLE_EVIDENCE_PHASE_BUDGET_MS = 11_000`); whatever was not read = "no evidence" (ratings 2–4). Failure: `logError` without ids. `SAMPLE_EVIDENCE_SPAN_LIMIT` and `SAMPLE_EVIDENCE_TIMEOUT_MS` are removed.
- `splitEvidenceByPeriod.ts` is kept and becomes the per-period quota (10 per person and period with `filterEvidenceByPeriod`): a period no longer competes with the others.
- Stored evidence: `type 'JIRA'`, `externalId`, real `title`, `url`, `suggestedByRovo = false`. R4 is extended to 363 days.

**Literal alternative, not recommended (question 1):** 4 calls of `jiraEvidenceSource.searchItems` per person. The queries [V] only receive `userId`, `first`, `after`: no verified date argument, so each call re-paginates the same lists (×4) with the same truncation. Only useful if the spike finds date filters; the port would not change.

**Calls and time (estimate, not measurement).** Measured today: Add ≈ 8.6 s with 4 people; resolver ≤ 25 s; TWG ≈ 0.9 s per page [V `block2.md`]; signals ≤ 30 users [V].

| Piece | Estimate |
| --- | --- |
| TWG lists per person (3 in parallel, 3–8 pages) | 3–7 s |
| Comments (≤ 40 calls, concurrency 8 per person) | ≈ 2 s |
| Evidence phase (concurrency = N ≤ 12, cap 11 s) with assignment signals in parallel (3–6 s) | ≤ 11 s |
| SQL writes in batches of 100, in series | N=4 ≈ 2 s; N=12 ≈ 4–5 s |
| Enqueue summaries (4 reviews in series, existing 20 s cap) | 1.5–5 s |
| **Total** | **N=4: 13–15 s · N=8: 15–18 s · N=12: 17–21 s** |

No per-element SQL queries (the read is HTTP; writes in batches). Parallelism: up to ~100 simultaneous TWG requests (12 people × 8 comments), which `retryTeamworkGraph` must absorb; if there are 429s, lower `SAMPLE_EVIDENCE_CONCURRENCY` to 8. Decision rule as in 13.5: if N=12 exceeds 18 s measured, lower `SAMPLE_MAX_PEOPLE`; `Add` is not split.

### 14.2 Period labels in general Insights (all reviews)

**Today [V].** `features/crossPeriod/utils/format.ts` `reviewHeaders` returns the full name of each review (adds the period and ordinal only if they repeat); axes, table headers and KPIs use it, e.g. `↑ 0.1 vs Sample – DEISER – Sep–Dec 2026`. `deltaText(change, previousName, unit)` already builds `↑ 0.1 vs {previousName}` and `CrossPeriodKpis` already builds `{first} → {last}`: **the phrase does not change, what is passed to it changes**.

**Wireframe v2 [V, looked at].** KPI `↑ 0.1 vs Q3` and `Q2 → Q4`; competency axes and `Teams over time` columns: `Q2 Q3 Q4` without year; `Ratings with evidence` bars: `Q2 2026` with year; context line `Q2, Q3 and Q4 2026. Only closed reviews with answers are included...` (today the code only has `Aggregated data only. Groups under 3 people are hidden. No rankings.`, question 6).

**Contract [P]** (`src/shared/types/crossPeriod.ts`; replaces `isSample?` of `CrossPeriodReviewView`):

```ts
export interface CrossPeriodReviewView {
  readonly reviewId: string;
  readonly reviewName: string;      // full name: tooltips and the evidence table
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  /** `Q4 2026`, or `Oct–Nov 2026` if another shown review ends in the same quarter. Unique among `reviews`. */
  readonly periodLabel: string;
  /** `periodLabel` without the year when every shown review ends in the same year (`Q4`, `Oct–Nov`). Unique among `reviews`. */
  readonly periodShortLabel: string;
}
// CrossPeriodInsightsView gains:
/** True if any review in `reviews` is a sample review (D-07). False when `reviews` is empty. */
readonly includesSampleData: boolean;
```
D-03 intact: they are data of the review.

**Rule (pure function `src/insight/domain/services/labelReviewPeriods.ts`) [P]:**
1. Calendar quarter of `periodTo` in UTC: `Q{ceil(month/3)} {year}`.
2. If two or more **shown** reviews (after range and team) share a label, only those use the month range (`Oct–Nov 2026`; with the year at each end if it crosses a year, `Nov 2025–Feb 2026`). `formatSamplePeriod` moves from `sample/.../formatSampleReviewName.ts` to `src/shared/formatPeriodRange.ts` (no entity imports another).
3. If there are still equal ones (e.g. two sets loaded on the same day), suffix ` (1)`, ` (2)` in the order of `reviews`.
4. `periodShortLabel`: without year if all the shown ones end in the same year; otherwise the same as `periodLabel` (`Q4 2025` and `Q4 2026` cannot both be `Q4`).
5. Sample periods (91-day stride) may fall in the same quarter (a 92-day quarter contains two `periodTo` 91 days apart): that is why rule 2 exists.

**Where it is computed:** `aggregateAcrossReviews.ts` (`reviews: slices.map(...)`) calls `labelReviewPeriods` on the already-filtered reviews and fills in both fields; `includesSampleData = slices.some(s => s.review.isSample === true)`. `getCrossPeriodInsights.ts` adds `includesSampleData` (also `false` in `notEnoughReviews`). `isSample` is removed from the DTO.

**Frontend [P]** (`static/frontend/src/features/crossPeriod/`):

| File | Today | Change |
| --- | --- | --- |
| `utils/format.ts` `reviewHeaders` | unique name | replace with helpers that return `periodShortLabel`, `periodLabel` and `reviewName`; remove the repeated-names logic (the backend does it); `competencyPoints` and `evidenceChartData` also carry the full name for the tooltip |
| `components/CrossPeriodKpis.tsx` | `previous` and `first → last` with names | `periodShortLabel` (`vs Q3`, `Q2 → Q4`); `MiniBars` (`labels`) with short label and full name in the tooltip (`MiniBars.tsx:33`) |
| `components/CompetencyTrend.tsx`, `CompetencyMiniChart.tsx` | table headers = names; `XAxis hide` | headers = `periodShortLabel`; tooltip (`PointTooltip`) with full name; a visible axis like the wireframe is a visual change (question 8) |
| `components/EvidenceTrend.tsx` | axis = name; table with `reviewName` + `SampleLabel` | axis = `periodLabel` (with year); `BarTooltip` with full name; **remove `SampleLabel` and its import**; the accessible table keeps `reviewName` and `Period` |
| `components/TeamTrend.tsx` | headers and cell `label` with names | headers = `periodShortLabel`; cell `label` `{team} · {reviewName}`; full name as header tooltip |
| `TeamReviewsBlock.tsx`, `ThemesOverTime.tsx` | do not use period headers | no change |

Tooltip with the full name in a `DataTable` header: ADS `Tooltip` or an accessible `title` (`ui-impl` decides, no inline style). Year per place, like the wireframe: KPI, competencies and `Teams over time` with the short one; evidence bars with the full one. Real reviews get the same label (`Q3 2026`), so it changes for every HR admin and manager, not only with samples.

### 14.3 Header notice with sample data

- Approved text: `Includes sample data. Remove it in Settings.`
- Backend: `includesSampleData` (14.2); the frontend does not look at `isSample`.
- Frontend: `pages/CrossPeriodInsightsPage.tsx`, below the filter row, `SectionMessage appearance="information"` (ADS, already used in `InsightsContent.tsx`). Chosen over `Text` because it conditions how the figures are read. No inline style.
- It replaces the `Sample` label of the evidence block (`61357fa`): `SampleLabel` is removed from `EvidenceTrend.tsx` and `isSample` from the DTO. `SampleLabel.tsx` remains in list, detail, My reviews, My results and a person's answers.
- Risk [D 4]: `Settings` is only shown to Jira administrators (D-06); an HR admin who is not one would see "Remove it in Settings" without being able to open it.

### 14.4 Stories per person, team and project

**Rules that do not change [V]:** rating 1 or 5 only with evidence (also Self, `pickSampleRating.ts`); ratings come only from a cryptographic `RandomSource`, never from ids, signals or `collaborationScore`; no AI in ratings or comments; comments without names (D-03). **Stories are not stored**: they are an in-memory plan during `Add`; no column, no table, no DTO, no log with a person's story.

**Model (`src/sample/domain/sampleStories.ts`, types and tables):**

```ts
export type SamplePersonStory =
  | 'ORDINARY'              // baseline profiles of 13.3
  | 'RECOVERS_AFTER_DIP'    // dip at period T (1 or 2), recovers afterwards
  | 'INFLATED_SELF_CLOSES'  // self far above peers, gap closes towards today
  | 'STEADY_STRONG'
  | 'NEW_JOINER'            // only in the latest 1 or 2 Closed reviews and the Open one
  | 'UNDERRATES_SELF'       // negative gap that closes
  | 'PEERS_DISAGREE';       // the 3 peers of each answer are far apart

export type SampleCommentTheme = 'FOLLOW_UP' | 'HANDOVERS' | 'UNBLOCKING' | 'COMMUNICATION';

/** One period of one person. Index k = period (0 most recent). */
export interface SamplePeriodPlan {
  /** False before the person joined: not a participant, no assignments, no answers in that review. */
  readonly present: boolean;
  /** Points added to the baseline draw of the peers' rating (profile of the period, 13.3). */
  readonly peerShift: number;
  /** Points added to the baseline draw of the Self rating. Absent: `selfLiftPercent` as today. */
  readonly selfShift?: number;
  /** The 3 peers of each answer are spread out. */
  readonly wide: boolean;
  /** Preferred comment theme, used with `SAMPLE_THEME_SHARE_PERCENT`. */
  readonly theme?: SampleCommentTheme;
}

export interface SamplePersonPlan {
  readonly accountId: string;
  readonly teamId: string;
  readonly story: SamplePersonStory;
  readonly periods: readonly SamplePeriodPlan[];                 // length 4
  /** Set by the project decline: answers cite an issue of this project when they can. */
  readonly projectKeyByPeriod?: readonly (string | undefined)[];
}
```

**Tables per story (made-up, adjustable values; points; columns k0 k1 k2 k3):**

| Story | `peerShift` | `selfShift` | Other |
| --- | --- | --- | --- |
| `RECOVERS_AFTER_DIP`, `T=1` | +0.2 · −1.4 · 0 · 0 | `selfLiftPercent` | `T` random 50/50; theme `FOLLOW_UP` at `T`, `UNBLOCKING` at k0 |
| `RECOVERS_AFTER_DIP`, `T=2` | +0.4 · −0.4 · −1.4 · 0 | same | |
| `INFLATED_SELF_CLOSES` | 0 · −0.2 · −0.3 · −0.3 | +0.4 · +0.9 · +1.3 · +1.6 | gap ≈ +0.4 today, +1.9 four periods ago |
| `STEADY_STRONG` | +0.7 in all 4 | +0.5 in all 4 | theme `COMMUNICATION` or `UNBLOCKING` |
| `UNDERRATES_SELF` | +0.4 · +0.4 · +0.3 · +0.3 | −0.1 · −0.6 · −1.0 · −1.3 | gap −0.5 today, −1.6 four periods ago |
| `PEERS_DISAGREE` | 0 | +0.3 | `wide = true` |
| `NEW_JOINER`, `J=0` (k0 and Open) | −0.4 at k0 | +0.3 | `present` only k0; `J` random 50/50 |
| `NEW_JOINER`, `J=1` (k1, k0 and Open) | +0.1 · −0.4 | +0.3 | `present` k0 and k1 |
| `ORDINARY` | 0 | `selfLiftPercent` | 25% of comments with theme `COMMUNICATION` |

Additive layers on top of `peerShift`: team dip and worsening project (below); total sum bounded to [−2.0; +1.5]. **Note:** `pickSampleRating` makes the current draw with the period's profile and adds `peerShift` converted to an integer with random rounding (`floor(s) + (random < frac(s) ? 1 : 0)`), bounded to 1–5; **afterwards** it applies the evidence rule (without evidence, 2–4). The Self of a person with a story: draw without lift + `selfShift`.

**`PEERS_DISAGREE`.** The 3 peer ratings of a person and question are drawn together (`pickDisagreeingRatings(hasEvidence, random): readonly [Rating, Rating, Rating]`): one low (1–2), one 3 and one high (4–5); without evidence 2, 3, 4. They are distributed in random order among their 3 reviewers, not by `reviewerId`. The 1 and the 5 carry evidence (current rule). `buildSampleAnswers` groups that person's PEER assignments by question.

**Team dip (only with ≥ 2 teams).** A random team with ≥ 3 people, `kd ∈ {1,2}`: `peerShift −1.2` at `kd`, `−0.4` at `kd−1`, 0 afterwards. [V `relativeHeat`] the `Teams over time` cell is team mean minus review mean: with 2 equal teams the relative effect is `−shift/2` (−0.6, `Clearly lower` ≤ −0.5); with 3, `−shift·2/3`. With one team it is not applied (all cells `Similar or higher`).

**Worsening project.** [V] `buildHeatmap` (`buildThemesAndHeatmap.ts`) **does not use the stored evidence**: `jiraProjectMembershipReader.ts` reads live by JQL (`assignee` or `reporter`, `updated` within the review's period, up to 1000 issues). A row requires ≥ 3 participating members, cells and signal require ≥ 3 with visible peer data, and `POSSIBLE_CONTEXT_ISSUE` only appears if the project's `Overall` is `CLEARLY_LOWER` (≤ −0.5 versus the review mean). The sample cannot write "project" anywhere; it can only lower the ratings of those who really worked on it. Design:
1. After reading evidence, `pickDecliningProject(evidenceByPeriod, accountIds, random)` counts, per project key (prefix of `externalId`, `/^([A-Z][A-Z0-9_]*)-\d+$/`), the people with ≥ 1 evidence item in k0. Candidates: ≥ 3 people and ≤ 70% of the total (contrast with the mean). At random; with no candidate, it is not applied (no error).
2. Those people receive `peerShift −1.1` at k0 and, if they have evidence from the project in k1, `−0.4` at k1; `projectKeyByPeriod` marks the project and `buildSampleAnswers` prioritizes citing an issue from it (theme `HANDOVERS`).
3. It cannot be guaranteed by construction (real membership is live JQL): it is verified in `david-dev` and the value adjusted.

**Assignment of stories per `Add` (`assignSampleStories`, pure, 100% random with `RandomSource`):**
- `slots = clamp(floor(N/2), 2, 6)` people with a story; the rest `ORDINARY`. Stories come from `[RECOVERS, INFLATED, STEADY, UNDERRATES, DISAGREE, NEW_JOINER]` shuffled; the first `slots` are taken. With N=12 all 6 come out; with N=4–5, two.
- People shuffled; one story per person. The loader can have any except `NEW_JOINER`.
- `NEW_JOINER` only with an eligible person: team of ≥ 5 (when removing them ≥ 4 remain in the old reviews); max `floor(N/4)`.
- Team that dips, `kd`, project, `T`, `J`: from the same `RandomSource`. Each `Add` is different.

**Presence, 3 of 3 and minimums of 3 (D-03) [P, the delicate part].**
- The new joiner is not a participant in reviews with `k > J`. If only the distribution were filtered, reviewees who had them as a peer would be left with 2 peers and their rating would be **hidden** (3 of 3). `assignSamplePeers` runs `assignPeers` once per **distinct set of participants** (≤ 3: all / without the `J=0` ones / without any new joiner) with `createSignalsSnapshot(gateway)`: it wraps the `CollaborationSignalsGateway`, reads **once** per reviewee with all candidates and serves each run by filtering `candidateIds` in memory. The TWG cost does not change.
- `assignPeers` fills in with colleagues of the same `teamId` [V `FALLBACK_REASON`]: each team needs ≥ 4 people in each review. The eligibility of `NEW_JOINER` (team ≥ 5) ensures it; the set without new joiners has ≥ 4 people and ≥ 3 per team with a row. Test `assertEveryoneHasThreePeers`.
- `cloneSampleAssignments` (13.4) now receives the assignments of each review's set; A/B/C labels reshuffled per review and reviewee; new ids.
- Anonymity: the rating shift depends on the **reviewee**, their team and their project, never on the reviewer; `pickSampleRating` does not receive `reviewerId`; there is no reviewer story. Black-box test (14.7).

**Comment templates per theme (`src/sample/domain/commentThemes.ts`).** `composeSampleComment` receives `theme?` and `projectKey?`; with probability `SAMPLE_THEME_SHARE_PERCENT = 55` and if the polarity fits (improvement themes with rating ≤ 2; strength themes with ≥ 4; rating 3 uses band), it uses the theme; otherwise, the approved band ones (12). They cite a real `{issue}` when there is evidence; without it, the variant with no citation. **Unapproved texts** (the implementer uses these drafts with `TODO(D-07)`):

| Theme | Polarity | With evidence | Without evidence |
| --- | --- | --- | --- |
| `FOLLOW_UP` | improvement | `Follow-up on {issue} slipped and open items were left waiting.` | `Follow-up on open items often slipped this period.` |
| `HANDOVERS` | improvement | `The handover of {issue} was unclear and led to rework.` | `Unclear handovers led to rework.` |
| `UNBLOCKING` | strength | `Proactively helped teammates unblock {issue}.` | `Proactively helps teammates unblock their tasks.` |
| `COMMUNICATION` | strength | `Shared progress on {issue} early and kept the team informed.` | `Communicates progress early and keeps the team informed.` |

Dips (person, team, project) → `FOLLOW_UP`/`HANDOVERS`; recovery and `STEADY_STRONG` → `UNBLOCKING`/`COMMUNICATION`. **Why themes rise and fall:** general Insights compares only the last two reviews (`REVIEWS_COMPARED = 2`, `getCrossPeriodThemes.ts`); the dips at k1 recover at k0, so `FOLLOW_UP`/`HANDOVERS` fall and `UNBLOCKING` rises. To ensure this, at least one dip story (`RECOVERS T=1` or `TEAM_DIP kd=1`) is forced to have its trough at k1 when any is drawn.

**Plausibility.** All reviews 100% complete and 3 of 3. Stories are ≤ 50% of people and almost symmetric: global means still rise ~3.1 → ~3.6 (13.3). Statistical test with a seeded PRNG (14.7).

### 14.5 Up to 3 teams per `Add`

**Contradiction with DECISIONS.md.** D-07 point 6 ("any real team of 4 or more"), point 13 ("selection of a single team") and point 15 do not deal with several teams: a written decision is needed (question 3). `Review.teamIds` is already an array [V `buildSampleReviews`], so the model supports it.

**Contract [P]** (`src/shared/types/sampleData.ts`):

```ts
export interface AddSampleDataRequest {
  /** 1 to `maxTeams` real teams, no repeats. Order = order of choice. */
  readonly teamIds: readonly string[];
}
export interface SampleDataStatusResponse {
  readonly teams: readonly SampleTeamOption[];
  readonly minTeamSize: number;   // 4
  readonly maxTeams: number;      // 3, calculated in the backend
  /** Most people in one set across all teams (provisional 12). The UI shows it, never compares. */
  readonly maxPeople: number;
  readonly sampleReviewCount: number;
}
// AddSampleDataResponse and RemoveSampleDataResponse: unchanged.
```
Constants: `SAMPLE_MAX_TEAMS = 3`; `SAMPLE_MAX_PEOPLE = 12` (already exists; now a total across teams). `teamId` disappears (resolver, hook, port and tests change in the same delivery).

**Resolver `addSampleData`:** `parsePayload(payload, ['teamIds'])` only checks keys: validate `string[]`, no repeats, 1–3, each id non-empty; otherwise `VALIDATION_ERROR`. `guardJiraAdmin` the same.

**Domain:**
- `validateSampleTeam.ts` → `resolveSampleTeams.ts` (the old one is deleted): `listTeams()` once and `listTeamMembers(teamIds)` **in a single call** (the port receives an array).
- **People in several teams.** `participants` has PK `(review_id, account_id)` [V `schema.ts`]: one `team_id` per person and review. Deterministic rule [P]: first the people in a single team; then the shared ones, by `accountId`, go to the team with the fewest people assigned so far (tie: order of choice). If a team ends up with < 4 distinct people: `VALIDATION_ERROR` (`Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.`, draft). The loader stays in the team they belong to (several: the one from the rule); if they belong to none, they go to the **first chosen team** and do not count toward the minimum.
- `selectSamplePeople.ts`: receives deduplicated teams, the loader and the total cap; guarantees 4 per team (by `accountId`, loader included) and distributes the rest in turns. One team: as today. With a cap of 12: 3 teams = 4+4+4 and **no `NEW_JOINER`**; 2 teams = 6+6.
- `buildSampleReviews.ts`: full `teamIds`; names below.
- `assignPeers` per set of participants (14.4): a peer may be from another team if the graph says so; the fallback is by the person's `teamId`.
- Signals and evidence: only once per person (not per team).
- `getSampleDataStatus.ts`: adds `maxTeams` and `maxPeople`.

**Time.** The cost depends on N people, not on the number of teams: with a cap of 12 = a team of 12 (17–21 s, 14.1). Raising the cap would require concurrency > 12 and does not fit in 25 s according to the estimate: not proposed until measured.

**Interface (same `TeamCard` grid, multi-select):**
- `SampleTeamPicker.tsx`: `selectedIds`, `onToggle(teamId)`, `maxSelected`; on reaching the maximum, the unselected ones are disabled (optional prop `isDisabled?` in `components/TeamCard.tsx`, shared with the wizard with no change for it).
- `SampleDataSection.tsx`: state `teamIds`; `Add sample data` with ≥ 1 team; `sample.add(teamIds)`.
- `useSampleData.ts`: `add(teamIds)`; shows the backend message for `VALIDATION_ERROR` (today always `ADD_ERROR`).
- `ports/SampleDataApi.ts` and adapter: types only.

**Review names with several teams [draft, needs approval].** Today [V]: `Sample – <team> – Sep–Dec 2026` and `Sample – <team> – In progress`. Proposal: teams in order of choice joined with ` + `: `Sample – DEISER + Atlas – Sep–Dec 2026`; with 3: `Sample – DEISER + Atlas + Core – Sep–Dec 2026`; if the list exceeds 40 characters: `Sample – 3 teams – Sep–Dec 2026`. Open: `Sample – DEISER + Atlas – In progress`. With 14.2 the long name no longer appears in axes or KPIs, only in tooltips, lists and headers.

**UI texts that change (draft; all need approval):**

| Place | Today | Draft |
| --- | --- | --- |
| `Sample data` description (approved today) | `Load five example reviews built from a real team and its Jira work: ...` | `Load five example reviews built from one to three real teams and their Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone.` |
| Selector help | `Teams with {n} or more people. If you are not in the team, you are added to the sample reviews so you can try the review form.` | `Choose up to {maxTeams} teams with {n} or more people each. Sample data uses at most {maxPeople} people in total. If you are not in a team you choose, you are added to the sample reviews so you can try the review form.` |
| Counter (new) | | `{k} of {maxTeams} teams selected` |
| Overlapping teams error (new) | | `Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.` |
| `Add sample data` button (approved), success (approved, dynamic counts), `Remove`, modal, HR warning, no-team warning | | no change |

`Review rules` (D-11): reviewed; no statement becomes false (assignment, limit of 3, 3 of 3, evidence 1/5, ≥ 3 per team and project hold the same; with several teams the distribution is the real one). Record in DECISIONS when implementing: "reviewed on 2026-12-08, no changes due to D-07 point 15".

### 14.6 Files and order

**Step 0, sequential, `domain-impl` (fixes the contract, 6 files):** `src/shared/types/sampleData.ts`, `src/shared/types/crossPeriod.ts`, `src/shared/formatPeriodRange.ts` (moves `formatSamplePeriod`), `src/sample/domain/ports.ts` (`SampleEvidenceReader`), `src/sample/domain/sampleStories.ts`, `src/sample/domain/sampleConstants.ts` (new constants; deletes `SAMPLE_EVIDENCE_SPAN_LIMIT` and `SAMPLE_EVIDENCE_TIMEOUT_MS`). With it `ui-impl` can already start.

**Step 1, in parallel (no shared files; each task creates its fixtures and does not touch `sampleFakes.ts`):**

| Task | Owner | Files |
| --- | --- | --- |
| B-stories | `domain-impl` A | `sample/domain/commentThemes.ts`; `services/{assignSampleStories,applyProjectDecline,pickDecliningProject,pickSampleRating,pickDisagreeingRatings,composeSampleComment,buildSampleAnswers}.ts`; `__fixtures__/storyFakes.ts`; their `__tests__` |
| B-teams | `domain-impl` B | `services/{resolveSampleTeams,selectSamplePeople,createSignalsSnapshot,assignSamplePeers,cloneSampleAssignments,buildSampleReviews,formatSampleReviewName}.ts` (delete `validateSampleTeam.ts`); `__fixtures__/teamFakes.ts`; tests |
| B-evidence | `domain-impl` C | `sample/infrastructure/twgJiraActivityReader.ts` (+ test with mocked TWG); `services/{gatherSampleEvidence,splitEvidenceByPeriod}.ts`; `shared/infrastructure/teamworkGraph.ts` (`budgetMs`); `rovo/infrastructure/jiraCommentActivity.ts` (exports); `__fixtures__/evidenceFakes.ts`; tests |
| B-insight-labels | `domain-impl` D | `insight/domain/services/{labelReviewPeriods,aggregateAcrossReviews,getCrossPeriodInsights}.ts`; `__fixtures__/crossPeriodFakes.ts`; `__tests__/{labelReviewPeriods,crossPeriodInsights}.test.ts` |
| F-crossperiod | `ui-impl` 1 | `features/crossPeriod/utils/format.ts`; `components/{CrossPeriodKpis,CompetencyTrend,CompetencyMiniChart,EvidenceTrend,TeamTrend,MiniBars}.tsx`; `pages/CrossPeriodInsightsPage.tsx` |
| F-sample-multi | `ui-impl` 2 | `features/settings/components/{SampleTeamPicker,SampleDataSection}.tsx`; `features/settings/hooks/useSampleData.ts`; `ports/SampleDataApi.ts`; `components/TeamCard.tsx` |

**Step 2, sequential after B-stories, B-teams and B-evidence (`domain-impl` E):** `services/{addSampleData,getSampleDataStatus}.ts`, `infrastructure/dependencies.ts`, `resolvers/addSampleData.ts`, `__fixtures__/sampleFakes.ts`, tests of `addSampleData`, `sampleStatusAndRemove` and `sampleDataEntryPoints`. Orchestration: (1) `resolveSampleTeams` → (2) `selectSamplePeople` → (3) `assignSampleStories` (decides presence) → (4) in parallel `assignSamplePeers` (signals snapshot, one run per set) and `gatherSampleEvidence` → (5) `splitEvidenceByPeriod` → (6) `applyProjectDecline` → (7) `buildSampleAnswers` per review with its plan → (8) `insertSet` (`participants` per review) → (9) enqueue summaries with the 20 s cap.

**Step 3, docs and verification:** `docs/DECISIONS.md` (new point if several teams are confirmed; D-11 "reviewed"), `docs/ARCHITECTURE.md`, `src/README.md`, `docs/SEED_DATA.md`. Verification: `npm run validate`, `forge lint` and in `david-dev` (tunnel active): schema spike (question 2); `Add` with 1, 2 and 3 teams and N = 4, 8, 12 measuring time; % evidence per period; `Q` labels; notice; team map with a team in a dip; themes that rise and fall; project map with `Possible context issue`; comparison with the v2 PNG. No changes to `manifest.yml` or scopes.

### 14.7 Mandatory tests (AGENTS.md §7 and new rules)

**Anonymity and fixed rules:**
- `pickSampleRating`/`buildSampleAnswers`: every rating 1 or 5 (peer and self) carries ≥ 1 evidence with any story, dip or project; without evidence never 1 or 5, not even with `peerShift` −2 or +1.5.
- No reviewer: `pickSampleRating` and `pickDisagreeingRatings` do not receive `reviewerId`; with the same random sequence, two different reviewers of the same reviewee receive the same set of ratings.
- `PEERS_DISAGREE`: the 3 ratings of each question are distinct and with range ≥ 2 with evidence; the 1/5 carries evidence; the order among reviewers changes with the sequence.
- Each present person has 3 peers and each review ≥ 3 people and ≥ 3 per team with a row (`assertEveryoneHasThreePeers`), with and without `NEW_JOINER`.
- `JSON.stringify` of `AddSampleDataResponse`, `SampleDataStatusResponse`, `CrossPeriodInsightsView` with samples and of the simulated logs: no `accountId`, `assignmentId`, story or peer label; `SampleDataSet` carries no `story`/`plan`.
- `cloneSampleAssignments`: labels redistributed per review and reviewee, with different sets per review.

**Stories:**
- `assignSampleStories`: `slots = clamp(floor(N/2), 2, 6)`; one story per person; the loader is never `NEW_JOINER`; `NEW_JOINER` only in a team ≥ 5 and ≤ `floor(N/4)`; with 1 team there is no team dip; with ≥ 2, one with `kd ∈ {1,2}`; reproducible with a fake `RandomSource`; a trough at k1 is forced when there is a dip.
- `NEW_JOINER`: `present` false outside its range; no participant, assignments or answers in those reviews.
- Statistical (seeded PRNG, 200 draws): sign and order of the Self–Peers gaps of table 14.4; `RECOVERS` rises after the trough; `STEADY` > `ORDINARY`; peer mean at k0 > k3.
- `pickDecliningProject`: ≥ 3 people with evidence from the project at k0 and ≤ 70%; with no candidate, none; `buildSampleAnswers` cites an issue from the project if one exists and its group ends up below the rest.
- `composeSampleComment`: with a theme and fitting polarity it uses the theme template and cites `KEY title`; without evidence it does not cite; non-fitting polarity or rating 3 uses band; no names; no LLM.

**Evidence:**
- `twgJiraActivityReader`: paginates until exhausted with a cap; the three lists in parallel; one comments call per issue (not per period), first those from `atlassianUserWorkQuery` only; only the person's comments; ignores Confluence; returns what was read when the deadline runs out and only rejects if it read nothing; logs without ids.
- `gatherSampleEvidence`: one call per person; a failure does not bring down the rest; concurrency and phase deadline respected.
- `splitEvidenceByPeriod`: own quota per period (150 recent issues do not empty k3); an empty period does not affect the others.
- `listNodes`: optional `budgetMs`; without it it behaves as today (`suggest-evidence` regression).

**Labels and notice:**
- `labelReviewPeriods`: `Q{n} {year}` by `periodTo`; two in the same quarter both use month range (year at each end if it crosses); with three, only the two that collide; range collision, `(1)`/`(2)`; `periodShortLabel` without year only if all end in the same year; labels always unique; two `periodTo` 91 days apart in a 92-day quarter.
- `aggregateAcrossReviews`: labels only of the shown reviews; `includesSampleData` only with ≥ 1 sample, `false` with empty `reviews` and with `notEnoughReviews`; the DTO has no `isSample`.
- Frontend (if there is a framework): `vs Q3` and `Q2 → Q4`; evidence axis with year; notice only with `includesSampleData`. Check in the browser against the v2 PNG.

**Several teams:**
- `resolveSampleTeams`: repeated, > 3 or nonexistent → `VALIDATION_ERROR`; < 4 people after deduplicating → `VALIDATION_ERROR`; shared person to the team with fewer people; non-member loader to the first team; `listTeamMembers` a single call.
- `selectSamplePeople`: total cap 12; ≥ 4 per team; loader included; 3 teams = 4+4+4; 1 team as today.
- `buildSampleReviews`: full `teamIds`; names for 1, 2, 3 teams and the `3 teams` case; one `team_id` per person.
- `addSampleData`: one `assignPeers` per set, `findCollaborators` once per reviewee, one evidence read per person; 5 `isSample` reviews; if `insertSet` fails, `removeByIds` with the 5 ids; with new joiners, everyone still has 3 peers in the old ones.
- `sqlSampleDataRepository`: the batch and `removeAll` tests are kept; add distinct participants per review.

### 14.8 Anonymity and permissions risks

- **Permissions:** no changes. `getSampleDataStatus`, `addSampleData` and `removeSampleData` keep `guardJiraAdmin` in the resolver; `getCrossPeriodInsights` keeps its guard and manager scope. `includesSampleData` and the labels open no new data: a manager without reports in the sample does not see it and their flag is `false`.
- **What each resolver exposes:** `getSampleDataStatus`: teams and four constants; `addSampleData`: counts; `getCrossPeriodInsights`: review names, period labels, a boolean and figures already calculated with 3/3. None returns `accountId`, story or peer label.
- **D-03 with stories:** there is no reviewer story; the shift depends on the reviewee, their team and their project; the A/B/C labels are shuffled per review. `PEERS_DISAGREE` shows the dispersion, not who produces it. The new joiner's absence from old reviews leaves 3 peers for each person.
- **R7:** the per-project map uses live membership by JQL; the project story cannot be guaranteed. Demo risk, verified in `david-dev`.
- **R8:** titles and URLs of issues up to 363 days old, read with the permissions of the person loading, are stored (R4 extended).
- **R9:** up to ~100 simultaneous TWG requests; if there are 429s, lower the concurrency.
- **R10:** orphaned `cross_period_themes` after `Remove`: unchanged (13.5).

### 14.9 Open questions (not decided)

1. **"Separately for each period"** (point 15) versus "one read per person distributed in memory" (14.1): there is no verified date argument in the TWG queries; 4 reads multiply the cost ×4 without avoiding truncation. Is the design accepted?
2. **Schema spike in `david-dev`:** introspection of the arguments of `atlassianUserWorkQuery`, `atlassianUserAssignedJiraWorkItems` and `atlassianUserReportedJiraWorkItems` (date filters?) and of the fields of `JiraWorkItemComment` (does it bring its issue?). Names are not invented; if they exist, the adapter is simplified without touching the port.
3. **Several teams (up to 3):** not in D-07 (points 6, 13 and 15). It needs a new point in DECISIONS, the shared-people rule and the total cap of 12 (3 teams = 4+4+4, no `NEW_JOINER`).
4. **`Remove it in Settings`** for an HR admin who is not a Jira administrator (D-06): accepted or is the text adapted?
5. **Texts to approve:** theme templates (14.4), names with 2–3 teams, description, selector help, counter and overlapping teams error (14.5).
6. **Context line of wireframe v2** (`Q2, Q3 and Q4 2026. Only closed reviews with answers are included. ...`) versus the current text; v2 takes precedence over v1. Is it changed now or does it stay outside D-07?
7. **`mostly Legal` in the wireframe's themes:** `CrossPeriodThemeView` only has `title`, `tone`, `trend`. Outside D-07; it would be a new DTO with its own anonymity rules.
8. **Axis of the competency mini charts:** today `XAxis hide`; the wireframe shows `Q2 Q3 Q4`. Is it shown (visual change) or only table and tooltip?
9. **Cap on people** (12) and evidence concurrency: after measuring with 4, 8, 12 and 18 in `david-dev`.
10. **Story values** (14.4): made up and adjustable, like 13.3.
11. **The new joiner does not appear in old reviews** and the number of participants per review changes: agreed?

Contradictions with DECISIONS.md: (a) point 15 "separately for each period" versus 14.1; (b) point 13 "a single team" versus 14.5; (c) the `Sample` label everywhere (point 10) is already replaced by point 15 in general Insights with the notice.
