# Technical specification and task breakdown — Fairview

> **Status (2026-12-08):** `FV-0`…`FV-6`, `FV-8` and `FV-9` implemented and deployed in `david-dev`; `FV-7` (seed data, install link and video) in progress. The status of each slice is in [`SLICES.md`](SLICES.md) and what is missing is in [`PENDING.md`](PENDING.md). The sections below describe the original design and may not reflect later decisions; where they differ, [`DECISIONS.md`](DECISIONS.md) and the Definition prevail.
>
> **Sources of truth:** [functional Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) (scope, rules, screens, criteria, data model), [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26), [Brand image and logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo), [Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv) and their [local copy in `docs/wireframes`](wireframes/README.md), [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (improvement proposals) and their images in [`docs/wireframes/v2`](wireframes/v2/README.md), [`SLICES.md`](SLICES.md), [`DECISIONS.md`](DECISIONS.md) and [`ARCHITECTURE.md`](ARCHITECTURE.md).
>
> **Golden rule:** do not invent fields, states, screens, UI texts or rules. If something is missing, write `TODO(D-xx)` with a link to `DECISIONS.md` and ask. The UI is in English and the texts are copied from the Definition/wireframes.

---

## 0. How to use this document

1. Work on **one vertical slice at a time**, the one `SLICES.md` marks as active. The parallelism in this document is **within the active slice**, not between different slices.
2. If it is decided to open several slices at once (parallel agents across slices), explicit authorization is required because it contradicts rule 1 of `AGENTS.md`. Section 9 includes the overlap analysis for that case.
3. Each task has a **lane** and **owned files**. An agent does not edit files from another lane; the shared files (`src/shared/types/**`, `manifest.yml`, this document) are edited only by lane `C` (contracts).
4. All tasks end with `npm run validate`. Those that touch the backend also run the slice's tests; those that touch the manifest run `forge lint`.

---

## 1. Deliverable and status

| Piece | Status |
| --- | --- |
| Forge manifest, real `app.id`, `global:ui` (D-20), `sql`, `rovo:agent`, `function`, `scheduledTrigger` | Done |
| Per-entity backend (`src/<entity>/...`), shared ports and DTOs | Done (FV-0; rest is skeleton) |
| Idempotent DDL for 8 tables and a single `migrationRunner` | Done |
| `health` resolver with `Result<T>` | Done |
| Independent frontend in `static/frontend` with React + ADS + Vite | Done (FV-0 shell) |
| `getCurrentUser` + `setHrGroup` resolvers, menu computed in the backend and `read:jira-user` scope | Done |
| Deploy and install/upgrade in DEV `david-dev` (v3.5.0) | Done |
| Reviews, assignment, forms, Rovo, insights, seed data | **Pending** |
| Visual verification in Jira of the manager/participant menu | **Pending** (D-07) |

---

## 2. Scope

### Inside the MVP

- Create, edit and launch reviews (HR).
- Automatic assignment of 3 peers from Teamwork Graph; HR can **remove** peers before launching.
- Invitations on launch: one self-review + one for each peer review (mechanism: D-01).
- Review form with evidence suggested by Rovo and clickable.
- Insights per review, with ratings and answers per person.
- `My reviews`: pending items and results (full results: D-05).

### Out (do not build)

Manager evaluation and final rating; manual HR validation or calibration; named rankings; reminders and escalations; multiple templates (only one editable); multi-language (the UI is English); PDF/CSV exports.

**Documented conflict:** the Open/Closed screen mentions "reviewer calibration (HR admin only)" while "manual HR calibration" is out of scope. **D-03 is closed as absolute anonymity**: any future calibration can only show aggregates and never the authors of peer answers; its concrete presentation is decided in FV-5/FV-6.

### Nice to have (FV-8 / FV-9)

`My results` and a full page of answers per person; cross-period insights. They are not started until FV-0…FV-7 are closed.

---

## 3. Roles and permissions

The check is done **always in the resolvers**, never only in the UI. The frontend hides elements, but the backend rejects them.

| Role | How it is determined | Can see/do | Cannot |
| --- | --- | --- | --- |
| `HR_ADMIN` | Jira group configurable by site administrators; `administrators` by default (D-06 closed for FV-0) | Full menu: Insights, Reviews, My reviews. Creates, edits, launches, shares, closes reviews. Sees insights and answers for everyone. | — |
| `MANAGER` | `reports-to` relationship of `AtlassianUser` in Teamwork Graph (D-04) | Insights and answers per person **only for their team**. | Edit reviews; see other teams. |
| `PARTICIPANT` | Any user included in a review (`Participant`) | Only `My reviews`: pending items and results of closed reviews. | See others' insights; edit reviews. |

Anonymity rules that affect permissions:

- HR and managers see peer answers only with `Peer A/B/C` labels, never with `accountId`.
- A participant **does** see who they themselves are in `My reviews`, but never who wrote a peer review about another person.
- Fewer than 3 of 3 peer answers = peer data hidden; team/project aggregates only with ≥3 people.

---

## 4. Data model and contracts

### 4.1 Entities (exact names and types from the Definition)

| Entity | Fields |
| --- | --- |
| `Review` | `id`, `name`, `status` (`DRAFT`｜`OPEN`｜`CLOSED`), `periodFrom`, `periodTo`, `windowOpens`, `windowCloses`, `teamIds[]`, `createdBy`, `launchedAt?`, `closedAt?` |
| `Question` | `id`, `reviewId`, `order`, `title`, `helpText?`, `competency`, `scaleMin = 1`, `scaleMax = 5` |
| `Participant` | `reviewId`, `accountId`, `teamId`, `managerAccountId` |
| `Assignment` | `id`, `reviewId`, `revieweeId`, `reviewerId`, `type` (`SELF`｜`PEER`), `peerLabel?` (`A`｜`B`｜`C`), `collaborationScore?`, `reason?`, `status` (`NOT_STARTED`｜`IN_PROGRESS`｜`SUBMITTED`), `removedAt?` |
| `Answer` | `id`, `assignmentId`, `questionId`, `rating` (1–5), `comment?`, `updatedAt` |
| `Evidence` | `id`, `answerId`, `type` (`JIRA`｜`CONFLUENCE`｜`BITBUCKET`｜`GOAL`｜`LINK`), `externalId?`, `title`, `url`, `suggestedByRovo` |
| `PersonSummary` | `reviewId`, `accountId`, `strengths`, `whereToGrow`, `context`, `generatedAt` |

Shared types in `src/shared/types` (`domain.ts`, `api.ts`, `result.ts`). The frontend imports them with `@shared/types`; it **does not duplicate them**. IDs: UUID generated in the backend; no `AUTO_INCREMENT`.

### 4.2 SQL mapping

`src/shared/infrastructure/sql/schema.ts`. One database per installation, MySQL-compatible, no foreign keys, one query per statement.

| Table | PK | Notes |
| --- | --- | --- |
| `reviews` | `id` | `team_ids` as JSON; ISO-8601 dates in `VARCHAR(40)` |
| `questions` | `id` | `order_index` in SQL = `order` in the model (ORDER is reserved) |
| `participants` | (`review_id`, `account_id`) | `team_id`, `manager_account_id` |
| `assignments` | `id` | `peer_label`, `collaboration_score`, `reason`, `status`, `removed_at` |
| `answers` | `id` | `rating`, `comment`, `updated_at` |
| `evidence` | `id` | `suggested_by_rovo`, `url` mandatory |
| `person_summaries` | (`review_id`, `account_id`) | Generated when the review is closed |
| `app_config` | `config_key` | FV-0 configuration (D-06); `hr-group` defaults to `administrators` |

### 4.3 Ports per entity

| Entity | Port | Operations |
| --- | --- | --- |
| `identity` | `IdentityProvider` | `getCurrentIdentity()` (Jira `/myself?expand=groups`) |
| `identity` | `ParticipantRoleRepository` | `findRoles(accountId)` from `participants` |
| `identity` | `AppConfigStore` | `getHrGroup`, `setHrGroup` (D-06) |
| `review` | `ReviewRepository` | `listReviews`, `getReview`, `saveDraft` |
| `assignment` | `TeamworkGraphGateway` | `findCollaborators(periodFrom, periodTo, revieweeId, candidateIds)` |
| `rovo` | `RovoGateway` | `suggestEvidence`, `summarizePerson` (+ themes/heatmap in FV-6) |
| `answer` / `evidence` / `insight` | Persistence ports per use case | Defined in `domain/ports.ts` when the slice is active |

`domain` never imports Forge, SQL, React or adapters. Adapters implement ports and are injected from the resolver.

### 4.4 Proposed API contracts

Internal resolver names; the payloads use **only** fields that exist in the data model. Any new field → `TODO(D-xx)`.

| Resolver | Slice | Payload (existing fields) | Result | Permission |
| --- | --- | --- | --- | --- |
| `health` | FV-0 | `ping?` | `Result<HealthResponse>` | Public |
| `getCurrentUser` | FV-0 | — | `Result<CurrentUserView>` | Authenticated |
| `setHrGroup` | FV-0 | `group` | `Result<AppConfigResponse>` | Jira admin only (D-06) |
| `listReviews` | FV-1 | `status?` | `Result<readonly Review[]>` | HR admin; manager filtered by team |
| `getReview` | FV-1 | `id` | `Result<Review>` | Depending on status and role |
| `saveDraftReview` | FV-1 | Review + Questions | `Result<Review>` | HR admin |
| `assignPeers` | FV-2 | `reviewId` | `Result<readonly Assignment[]>` | HR admin |
| `removePeer` | FV-2 | `assignmentId` | `Result<Assignment>` | HR admin, Draft only |
| `launchReview` | FV-2 | `reviewId` | `Result<Review>` | HR admin, Draft only |
| `getMyAssignments` | FV-3 | `reviewId?` | `Result<readonly Assignment[]>` | Participant (own) |
| `saveAnswer` | FV-3 / FV-4 | `assignmentId`, `questionId`, `rating`, `comment?`, evidence | `Result<Answer>` | Reviewer of the assignment |
| `submitAssignment` | FV-3 / FV-4 | `assignmentId` | `Result<Assignment>` | Reviewer of the assignment |
| `suggestEvidence` | FV-4 / FV-6 | `reviewId`, `assignmentId`, `questionId` | `Result<readonly Evidence[]>` | Reviewer; period only |
| `closeReview` | FV-5 | `reviewId` | `Result<Review>` | HR admin |
| `getInsights` | FV-5 | `reviewId`, `teamId?`, `project?` | `Result<InsightsView>` (derived DTO) | HR admin / manager (team) |
| `getPersonAnswers` | FV-5 / FV-8 | `reviewId`, `accountId` | `Result<PersonAnswersView>` (anonymized DTO) | HR admin / manager; D-05 |
| `summarizePerson` | FV-6 | `reviewId`, `accountId` | `Result<PersonSummary>` | HR admin / manager |

Resolvers reduce `context` to the needed fields at the start, do not throw exceptions, log with `console.error` and return `ok`/`err` (`src/shared/result.ts`). No response DTO includes the `accountId` of a peer author; `src/shared/anonymity.ts` has the `assertNoPeerAuthorLeak` guard for future peer DTOs.

In Custom UI, `invoke` routes to the single resolver declared in the module. `src/app/resolvers.ts` is the composition root that dispatches by `functionKey` to the handlers of each use case, without moving business rules into the dispatcher.

---

## 5. Business rules

### 5.1 Dates

| Concept | Fields | Use |
| --- | --- | --- |
| Period under review | `periodFrom`…`periodTo` | Range of the evidence and of the collaboration signals used to assign peers |
| Review window | `windowOpens`…`windowCloses` | When answering is possible; at `windowCloses` the review moves to Closed |

Validation: `periodFrom < periodTo`, `windowOpens < windowCloses`. All comparisons in the backend.

### 5.2 States

```
DRAFT --Launch--> OPEN --windowCloses / Close review--> CLOSED
```

No way back. When opening from the list: Draft → People tab (editable); Open/Closed → Insights tab (read-only).

### 5.3 Peer assignment

1. Candidates: people in the same review, excluding the person themselves and their manager.
2. `score = 3·sharedWorkItems + 1·crossComments + 2·coEditedPages + 2·sharedGoals` in the reviewed period. Weights configurable in code; these are the initial ones.
3. The 3 candidates with the highest score are assigned, in descending order of the reviewee's total score.
4. Limit: a reviewer receives at most **3** peer reviews; if they are at the limit, the next candidate is taken.
5. If there are not 3 candidates with score > 0, it is filled with people from the same team with the lowest load.
6. Each assignment stores a human-readable reason, e.g. `"14 shared work items · 22 comments"`.
7. In Draft, HR can remove a peer; it cannot add manually in the MVP.
8. Editing a Draft recomputes the assignment **only** if the period or the teams change.

### 5.4 Evidence

- Self: optional. Peer: **at least one is mandatory if `rating` is 1 or 5**; without it the user cannot go to the next question or submit.
- Types: `JIRA`, `CONFLUENCE`, `BITBUCKET`, `GOAL`, `LINK` (pasted manually).
- Only items created, updated or resolved within `periodFrom..periodTo`.
- Every evidence item is saved with its `url` and opens in a new tab. With ≥1 evidence item on an extreme rating: green confirmation.

### 5.5 Anonymity

- Labels `Peer A`, `Peer B`, `Peer C` stable per person, random order per person.
- A person's peer ratings and comments only if **3 of 3** have answered; otherwise a hidden-data message (exact text not yet legible in [`05-person-answers.png`](wireframes/05-person-answers.png): **do not invent**).
- Team or project aggregates only with **≥3 people**. The wireframe [`04-insights-open.png`](wireframes/04-insights-open.png) states: `Aggregated data only. Groups under 3 people are hidden. No rankings.`
- The `accountId` of the author of a peer answer **never** appears in the API or the UI (except the person themselves in `My reviews`).

### 5.6 Rovo

| Does | Does not do |
| --- | --- |
| Suggest evidence from the period for each question; summarize strengths, where to grow and context; detect recurring themes; flag possible context problems by project/client | Give or suggest ratings; order people by performance; show evidence outside the period; reveal peers' identity |

The guardrails prompt is already in `manifest.yml`. The actions are added in FV-6 and always go through `RovoGateway` with permission checks in the backend. Violet = AI, never buttons or people's data.

### 5.7 Completeness and KPIs (backend computation)

- `Completed = submitted answers / expected answers` (self-reviews + peer reviews). In Draft a dash is shown.
- Open/Closed KPIs: completion, ratings with evidence, self vs peers gap, peer reviews submitted.
- The UI only paints the values it receives; it does not compute averages, gaps or thresholds.

---

## 6. Navigation and screens (texts in English)

### 6.0 Local copy of the wireframes

The 7 PNGs are in [`docs/wireframes/`](wireframes/README.md) with an OCR transcription next to them. The screens redesigned in [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (Insights of a review, general Insights, Pending reviews, logo and illustration) are in [`docs/wireframes/v2/`](wireframes/v2/README.md) and prevail over v1. The following table collects the texts that can already be read in them; **the PNG prevails** and the OCR may have errors.

| Wireframe | Visible texts |
| --- | --- |
| [`02-new-review-wizard`](wireframes/02-new-review-wizard.png) | `New performance review`, `Review name`, `Teams to review`, `Period under review`, `The work people did between these dates is what gets reviewed. Rovo only suggests evidence from this period.`, `Review window`, `When people can answer. Invitations are sent when you launch; the review closes automatically on the close date.`, `From`, `To`, `Opens`, `Closes`, `Review rules` |
| [`03-review-detail-draft`](wireframes/03-review-detail-draft.png) | `Launch email each person their self-review, plus one for every peer review they were assigned.`, `Reviews completed`, `Self-reviews`, `Peer reviews`, `Ratings with evidence`, `Person`, `Manager`, `Peers from Teamwork Graph`, `Showing 5 of 24 people` |
| [`04-insights-open`](wireframes/04-insights-open.png) | `Aggregated data only. Groups under 3 people are hidden. No rankings.`, `All teams`, `All projects`, `Ratings by person`, `Peer rating distribution`, `Recurring themes in comments`, `Projects and clients`, `Potential context issue`, `Reviewer calibration`, `Visible to HR only`, `Average given`, `vs. other reviews`, `With evidence` |
| [`05-person-answers`](wireframes/05-person-answers.png) | `Review of Lucia Martin`, `You review as: Peer`, `Anonymous to Lucia`, `Back to insights`, `Self average`, `Peers average`, `Gap`, `Ratings with evidence`, chips `Self` / `Peer A` / `Peer B` / `Peer C`, `Summary by Rovo`, `Strengths`, `Where to grow`, `Context` |
| [`06-my-reviews`](wireframes/06-my-reviews.png) | `Your work from Jul 1 - Dec 31, 2026 - answer by Jan 15, 2027`, `Self-review`, `About you - evidence optional`, `Peer review - anonymous`, `Not started`, `2 of 5 answered`, `Continue`, `Start`, `My results`, `Review`, `Self`, `Peers avg`, `Evidence`, `View` |
| [`07-peer-answer-form`](wireframes/07-peer-answer-form.png) | `Question 1 of 5`, `Execution`, `Delivers quality work on time`, `Think about what Lucia delivered in this period: quality, deadlines and how reliable her work was for others.`, `Your rating`, `Far below`, `Far above`, `Comment`, `Suggested by Rovo from Teamwork Graph`, `Evidence for this question`, `Tick what supports your rating. Open items in a new tab to check.`, `+ Add evidence by link`, `Previous`, `Save & continue`. Green confirmation (partial OCR): `... needs evidence. 2 items attached — you can submit this answer.` |

### 6.1 Navigation

- `Insights` (HR admin; manager only their team)
- `Reviews` (HR admin)
- `Me` group → `My reviews` (everyone)

Items that are not allowed are not shown in the UI **and** are rejected in the backend.

### 6.2 Reviews — list

Table: `Review` (link), `Period`, `People`, `Completed` (bar + %, dash in Draft), `Status`. Primary button `+ Create review`. Order: Draft, Open, Closed; each group by date descending.

### 6.3 New review / edit wizard

**Vertical** wizard on the left: `Details`, `People`, `Questions`. Below, a `Review rules` accordion closed by default.

- `Details`: `Review name`; `Period under review` (From/To) with `The work people did between these dates is what gets reviewed. Rovo only suggests evidence from this period.`; `Review window` (Opens/Closes) with `When people can answer. Invitations are sent when you launch; the review closes automatically on the close date.` (`02-new-review-wizard`).
- `People`: team selection (Jira Teams or groups) with number of people.
- `Questions`: template of 5 competencies, 1–5 scale; add, edit, reorder, remove.
- `Save review`: saves as Draft, computes the assignment and goes to the detail.

### 6.4 Review detail

Tabs always `Insights · People · Details`. Header: name, status and a `Share` button (copies the link). In Draft, also `Launch review`.

**Draft**

- Insights: empty state `No insights yet` + Launch button.
- People: 4 KPIs at zero (`Reviews completed`, `Self-reviews 0/N`, `Peer reviews 0/M`, `Ratings with evidence`). Table `Person`, `Manager`, `Peers`; each peer is a chip with × to remove. No alerts.
- Details: summary + `Edit details` (opens the wizard).
- `Launch review`: confirmation → Open + invitations (D-01). The `03-review-detail-draft` wireframe adds the text `Launch email each person their self-review, plus one for every peer review they were assigned.`

**Open / Closed**

- Insights (default): team and project filters; KPIs completion, ratings with evidence, self vs peers gap, peer reviews submitted.
- `Ratings by person`: `Person`, `Self`, `Peers avg`, `Gap`, `Evidence`, `View answers` button.
- Ratings distribution, recurring themes, heatmap by project/client with a possible context-problem signal, reviewer calibration for HR admin only (D-03).
- People (read-only): `Person`, `Manager`, `Peers`, `Self-review`, `Peer reviews (x of 3)`.
- Details: read-only.

### 6.5 My reviews

- One card per Open review with pending tasks: pending self-review and peer reviews, with status `Not started` or `x of 5 answered`, and a `Start` / `Continue` button. **What has already been submitted does not appear.** Header of the `06-my-reviews` wireframe: `Your work from Jul 1 - Dec 31, 2026 - answer by Jan 15, 2027`.
- `My results` table: closed reviews about me, columns `Self`, `Peers avg`, `Evidence` and `View`.

### 6.6 Review form

- One question per screen + progress bar.
- Context labels: role (`Self` / `Peer`), `Anonymous to X` for peers and deadline.
- 1–5 scale: `Far below`, `Below`, `Meets`, `Above`, `Far above`. Optional comment.
- `Suggested by Rovo from Teamwork Graph` panel (`Evidence for this question`): items from the period with a checkbox, a linked title (new tab) and a `+ Add evidence by link` option. Wireframe text: `Tick what supports your rating. Open items in a new tab to check.`
- Peer with rating 1 or 5 and 0 evidence: warning message and `Next` blocked. With ≥1: green confirmation.
- Autosave; `Continue` resumes at the first unanswered question.

### 6.7 A person's answers (NICE TO HAVE, FV-8)

Own route from `View answers`. Breadcrumb, name, `Back to insights`, previous/next arrows. KPIs: `Self average`, `Peers average`, `Gap`, `Ratings with evidence`. Per question: chips `Self`, `Peer A`, `Peer B`, `Peer C`, peers' average and comments with clickable evidence. Right column: `Summary by Rovo` (`Strengths`, `Where to grow`, `Context`). Without 3 of 3: hide peers and show a notice.

### 6.8 General Insights (NICE TO HAVE, FV-9)

Comparison across closed reviews; selector `last 3 reviews` / `last 2 years` and a team filter. KPIs with variation: peer average rating, % with evidence, completion, self vs peers gap. Rating per competency and period, % with evidence, team heatmap, themes rising/stable/falling.

### 6.9 My results (NICE TO HAVE, FV-8)

Only with a `CLOSED` review. KPIs: self-rating, peers average, evidence items. Self vs Peers bars per question and `Summary by Rovo`. **Never** individual peer answers.

---

## 7. Design and tokens

The identity is translated into ADS; the hex values are a brand reference, **not inline styles**. Use ADS components, `xcss` and `token()`; consult the `ads` MCP before writing UI and `ads_get_a11y_guidelines` for buttons/forms/focus.

| Color | Hex | Semantic use |
| --- | --- | --- |
| Ink | `#172038` | Text and wordmark |
| Teal 300 / Fair Teal / Teal 700 | `#7FD1C9` / `#109A90` / `#0B7A74` | Peers: fills / charts / text and actions |
| Self Amber / Amber 700 | `#F4A62A` / `#9A5A00` | Self: charts / text |
| Rovo Violet | `#6B5BD2` | AI only (suggestions and summaries) |
| Mist | `#F4F7F8` | Surfaces |

Special rules: amber never for warnings; violet never for buttons or people's data; states (success/warning/error) come from ADS; in charts amber = self, teal = peer average. Logo: 3 teal arcs (peers) + amber center (person), with no contact between them.

---

## 8. Test strategy

### Non-negotiable minimums (`AGENTS.md` §7)

| Test | Slice | Location |
| --- | --- | --- |
| Assignment: limit of 3, fallback and human-readable reason | FV-2 | `src/assignment/domain/services/__tests__/assignPeers.test.ts` |
| Evidence mandatory on ratings 1 and 5 | FV-4 | `src/evidence/domain/services/__tests__/validateEvidence.test.ts` |
| Anonymity: <3 peer answers hidden and no `accountId` in the API | FV-4/FV-5 | `src/insight/domain/services/__tests__/anonymizePeerAnswers.test.ts` |
| `Result` helpers | Bootstrap | `src/shared/__tests__/result.test.ts` (done) |

Every new rule adds its unit test next to the service. Services are tested with fake ports (no Forge). Resolvers are checked separately: denied permissions return `err`, they never throw.

---

## 9. Parallelization plan

### 9.1 Lanes

| Lane | Responsibility | Files it owns | Can start when |
| --- | --- | --- | --- |
| `C` Contracts | DTOs, ports, API types, decision TODOs | `src/shared/types/**`, `<entity>/domain/ports.ts`, `static/frontend/src/types/**` | When the slice opens |
| `D` Domain | Pure use cases, one file per use case | `<entity>/domain/services/**` and their `__tests__` | After `C` |
| `I` Infrastructure | SQL / Teamwork Graph / Rovo / identity adapters | `<entity>/infrastructure/**`, `src/shared/infrastructure/sql/**` | After `C` |
| `R` Resolvers | Permissions, payload → use case → `Result` | `<entity>/resolvers/**`, `manifest.yml` if it adds a function | After `D` and `I` |
| `U` UI | Pages, features, components, hooks, frontend adapters | `static/frontend/src/**` | After `C` (works against the port interface) |
| `T` Tests/data | Integration tests, fixtures, seed data, demo script | `__tests__`, `docs/DEMO.md`, seed | In parallel with `D` except tests that require `I` |

### 9.2 Waves within a slice

```
Wave 1 (sequential): C  → freezes the slice's contracts
Wave 2 (PARALLEL):    D  |  I  |  U  |  T(fixtures)
Wave 3 (PARALLEL):    R  |  T(tests that need adapters)
Wave 4 (sequential):  integration + npm run validate + forge lint + report
```

### 9.3 Rules to avoid collisions

- Only one agent writes `src/shared/types/**` and `manifest.yml` per wave. If another task needs a change there, it asks lane `C`.
- Each use case is a separate file: two agents can work on `assignPeers.ts` and `validateEvidence.ts` simultaneously without overlap.
- ADS components are created in `static/frontend/src/components/` and features in `static/frontend/src/features/<slice>/`; nobody edits `App.tsx` except lane `U` of the slice that adds the route.
- If a `D-xx` decision is open, lane `D` can implement the logic **injecting the pending value as a parameter** and leaving a `TODO(D-xx)`; lane `R` cannot wire the real source until it is closed.

### 9.4 If several slices are parallelized (requires authorization)

| Slice | Overlaps with | Risk |
| --- | --- | --- |
| FV-1 / FV-2 | `review` (ReviewRepository, Review resolvers) | High: same entity and same wizard |
| FV-3 / FV-4 | `answer`, `evidence`, form | High: same form component |
| FV-5 / FV-6 | `insight`, `rovo`, Insights screen | Medium: same insights DTO |
| FV-7 | Drawn from all | Can only start at the end |
| FV-8 / FV-9 | `insight`, insights page | Low between them, high with FV-5 |

Conclusion: safe parallelism is **intra-slice**; cross-slice only for documentation/seed tasks that do not touch product code.

---

## 10. Task breakdown per slice

Legend: `C` contracts · `D` domain · `I` infrastructure · `R` resolvers · `U` UI · `T` tests/data. Tasks in the same wave run in parallel.

### FV-0 — Installable app and role-based skeleton

**Goal:** role-based menu, `health`, DDL, full page without errors. **Decisions applied:** D-03 (absolute anonymity) and D-06 (HR group configurable only by jira-admin). The presentation of calibration is still pending for FV-5/FV-6 and the origin of teams for FV-1.

| ID | Lane | Task | Files / output | Status |
| --- | --- | --- | --- | --- |
| FV0-01 | C | Define `CurrentUserView`, `MenuKey`, `JiraIdentity`, config DTOs and the D-03 guard | `src/shared/types/**`, `src/shared/anonymity.ts`, `src/identity/domain/ports.ts` | Done |
| FV0-02 | D | Use cases `resolveMenuForUser`, `resolveCurrentUser` and `isSiteAdmin` | `src/identity/domain/services/**` | Done |
| FV0-03 | I | Identity adapter from Jira `/myself?expand=groups`; SQL repos for roles and `app_config` | `src/identity/infrastructure/**` | Done |
| FV0-04 | R | `getCurrentUser`/`setHrGroup` resolvers with `Result`, permissions and the module's composition root | `src/identity/resolvers/**`, `src/app/resolvers.ts` | Done |
| FV0-05 | U | Shell with `Insights`, `Reviews`, `Me > My reviews` navigation filtered by the menu returned by the backend | `static/frontend/src/app/**`, `components/`, `features/identity/**` | Done |
| FV0-06 | T | Tests for role-based menu, HR configuration, admin check, anonymity and `health` | `__tests__` next to the services | Done (18 tests) |
| FV0-07 | T | Verify the full page in `david-dev`: clean console, DDL created and data for non-HR roles | `docs/DEMO.md` | Partial: deploy/install done; visual verification pending (D-07) |

**Menu derived in the backend:** HR admin → `Insights`, `Reviews`, `My reviews`; manager → `Insights`, `My reviews`; participant → `My reviews`. The frontend does not compute roles or permissions.

**Criteria:** clean `forge lint`; clean `npm run validate`; `health` returns `Result` without throwing; 8 tables with idempotent DDL and a single `migrationRunner` (the FV-0 resolvers run it memoized so the first invocation does not depend on the hourly trigger); app deployed and installed with the `read:jira-user` scope. **Pending:** check in the browser that there are no console errors and that the hidden menu works for manager/participant once seed data exists (D-07).

---

### FV-1 — HR creates a review in Draft

**Goal:** list + wizard (Details/People/Questions) + Draft detail. **Decisions applied:** D-04 (manager from Teamwork Graph) and D-06 (teams = Jira Teams from Teamwork Graph).

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV1-01 | C | DTOs `ListReviewsQuery`, `CreateReviewInput`, `ReviewView`; validate that no new fields appear | `src/shared/types/**`, `src/review/domain/ports.ts` | 1 | — |
| FV1-02 | D | `validateReviewInput.ts`: `periodFrom < periodTo`, `windowOpens < windowCloses`, ≥1 team, ≥1 question | `src/review/domain/services/validateReviewInput.ts` + test | 2 | FV1-01 |
| FV1-03 | D | `saveDraftReview.ts`: UUID, 5-competency template, 1–5 scale, recomputation only if period/teams change | `src/review/domain/services/saveDraftReview.ts` + test | 2 | FV1-01 |
| FV1-04 | I | `SqlReviewRepository`: `listReviews`, `getReview`, `saveDraft` + Questions | `src/review/infrastructure/**` | 2 | FV1-01 |
| FV1-05 | R | `listReviews`, `getReview`, `saveDraftReview` resolvers with HR admin permissions | `src/review/resolvers/**` | 3 | FV1-02…04 |
| FV1-06 | U | `Reviews` page + table ordered Draft/Open/Closed with `Completed` | `static/frontend/src/pages/ReviewsPage.tsx`, `features/reviews/**` | 2 | FV1-01 |
| FV1-07 | U | Vertical wizard with 3 steps and a `Review rules` accordion; navigation between visited steps | `static/frontend/src/features/reviewWizard/**` | 2 | FV1-01 |
| FV1-08 | U | Draft detail: tabs, 4 KPIs at zero, Person/Manager/Peers table with × chips | `static/frontend/src/features/reviewDetail/**` | 2 | FV1-01 |
| FV1-09 | T | Tests for validation, list order and conditional recomputation | `__tests__` | 2 | FV1-02, FV1-03 |
| FV1-10 | T | D-04 and D-06 closed: manager via `reports-to`, teams via Jira Teams; no pending TODO | `docs/DECISIONS.md`, report | 4 | — |

**Criteria:** see `SLICES.md` FV-1. D-04 and D-06 resolved; People and recomputation use Jira Teams and the `reports-to` relationship.

---

### FV-2 — 360 assignment and launch

**Goal:** compute peers from Teamwork Graph, explain the reason, launch. **Blocked by:** D-01.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV2-01 | C | `CollaborationSignal`, `FindCollaboratorsInput`, `Assignment` DTO with `reason` | `src/assignment/domain/entities.ts`, `ports.ts` | 1 | FV1-01 |
| FV2-02 | D | `scoreCollaboration.ts`: exact formula with constant weights | `src/assignment/domain/services/scoreCollaboration.ts` + test | 2 | FV2-01 |
| FV2-03 | D | `assignPeers.ts`: exclude self/manager, top 3, limit 3 per reviewer, team fallback, human-readable reason | `src/assignment/domain/services/assignPeers.ts` + test | 2 | FV2-01, FV2-02 |
| FV2-04 | I | `TeamworkGraphCollaboratorsGateway`: signals within `periodFrom..periodTo` | `src/assignment/infrastructure/**` | 2 | FV2-01 |
| FV2-05 | I | Assignment persistence + `removePeer` | `src/assignment/infrastructure/**` | 2 | FV2-01 |
| FV2-06 | R | `assignPeers`, `removePeer`, `launchReview` resolvers (Draft only, HR admin); TODO(D-01) invitations | `src/assignment/resolvers/**` | 3 | FV2-03…05 |
| FV2-07 | U | Peer chips with × in People; `Launch review` confirmation | `static/frontend/src/features/reviewDetail/**` | 2 | FV2-01 |
| FV2-08 | T | Mandatory tests: limit 3, fallback, reason; invitations test pending D-01 | `src/assignment/domain/services/__tests__/**` | 2 | FV2-03 |

**Criteria:** formula, limit, fallback, reason and tests; invitations **blocked** by D-01.

---

### FV-3 — Participant self-review

**Goal:** one-question-per-screen self form, autosave. **Blocked by:** D-08 (prompts).

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV3-01 | C | `AnswerRepository` ports, form view model (role, deadline, progress) | `src/answer/domain/ports.ts`, `static/frontend/src/types/**` | 1 | — |
| FV3-02 | D | `saveAnswer.ts` and `submitAssignment.ts`: 1–5 scale, optional comment, `updatedAt` | `src/answer/domain/services/**` + tests | 2 | FV3-01 |
| FV3-03 | D | `resumeAtFirstUnanswered.ts`: index of the first unanswered question | `src/answer/domain/services/**` + test | 2 | FV3-01 |
| FV3-04 | I | `SqlAnswerRepository` | `src/answer/infrastructure/**` | 2 | FV3-01 |
| FV3-05 | R | `getMyAssignments`, `saveAnswer`, `submitAssignment` resolvers; reviewer permission | `src/answer/resolvers/**`, `src/assignment/resolvers/**` | 3 | FV3-02…04 |
| FV3-06 | U | `My reviews`: cards with `Start`/`Continue`, status `Not started` / `x of 5 answered`, hide submitted | `static/frontend/src/pages/MyReviewsPage.tsx`, `features/myReviews/**` | 2 | FV3-01 |
| FV3-07 | U | Form: progress bar, `Self` labels, deadline, `Far below…Far above` scale, autosave | `static/frontend/src/features/answerForm/**` | 2 | FV3-01 |
| FV3-08 | T | Tests for saving/resuming and for self evidence being optional | `__tests__` | 2 | FV3-02, FV3-03 |

---

### FV-4 — Peer review with Rovo evidence and anonymity

**Goal:** mandatory evidence on 1/5, Rovo panel, real anonymity. **Blocked by:** D-05, D-08.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV4-01 | C | `SuggestEvidenceInput`, `Evidence`, anonymized view model (`Peer A/B/C`, no `accountId`) | `src/evidence/domain/ports.ts`, `src/shared/types/**`, `src/rovo/domain/ports.ts` | 1 | — |
| FV4-02 | D | `validateEvidence.ts`: rating 1 or 5 requires ≥1 evidence item; allowed types; URL mandatory | `src/evidence/domain/services/validateEvidence.ts` + test | 2 | FV4-01 |
| FV4-03 | D | `filterEvidenceByPeriod.ts`: created/updated/resolved within `periodFrom..periodTo` | `src/evidence/domain/services/filterEvidenceByPeriod.ts` + test | 2 | FV4-01 |
| FV4-04 | D | `anonymizePeerAnswers.ts`: stable labels, random order, no `accountId`, hide if <3 of 3 | `src/insight/domain/services/anonymizePeerAnswers.ts` + test | 2 | FV4-01 |
| FV4-05 | I | `RovoEvidenceGateway` (uses `RovoGateway`); TODO(D-08) for prompts/actions | `src/rovo/infrastructure/**` | 2 | FV4-01 |
| FV4-06 | I | Evidence persistence | `src/evidence/infrastructure/**` | 2 | FV4-01 |
| FV4-07 | R | `suggestEvidence` and `saveAnswer` resolvers with Peers validation + period filter | `src/evidence/resolvers/**`, `src/answer/resolvers/**` | 3 | FV4-02…06 |
| FV4-08 | U | Peer form: `Anonymous to X` label, `Suggested by Rovo` panel, checkbox, new-tab links, `+ Add evidence by link` | `static/frontend/src/features/answerForm/**` | 2 | FV4-01 |
| FV4-09 | U | `Next` blocked on 1/5 without evidence; green confirmation with ≥1 | `static/frontend/src/features/answerForm/**` | 2 | FV4-01 |
| FV4-10 | T | Mandatory tests: evidence 1/5, anonymity <3, `accountId` audit in answers | `__tests__` | 2 | FV4-02, FV4-04 |

**Criteria:** all except the exact texts of the hidden-data notice and the scope of `View answers` (D-05/D-08).

---

### FV-5 — Closing and Insights per review

**Goal:** closing, KPIs, ratings table, themes, heatmap, HR calibration. **Blocked by:** D-02, D-03, D-05.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV5-01 | C | Insights DTOs (KPIs, `Ratings by person` rows, themes, heatmap, calibration); no peer `accountId` | `src/insight/domain/entities.ts`, `static/frontend/src/types/**` | 1 | — |
| FV5-02 | D | `aggregateReview.ts`: completion, ratings with evidence, gap, peer reviews submitted; ≥3 people threshold | `src/insight/domain/services/aggregateReview.ts` + test | 2 | FV5-01 |
| FV5-03 | D | `closeReview.ts`: Open→Closed transition and `PersonSummary` generation; TODO(D-02) automatic closing | `src/insight/domain/services/closeReview.ts` + test | 2 | FV5-01 |
| FV5-04 | D | `buildThemesAndHeatmap.ts` from comments and project/client; possible-problem signal | `src/insight/domain/services/**` + test | 2 | FV5-01 |
| FV5-05 | I | `PersonSummary` persistence and aggregate queries | `src/insight/infrastructure/**` | 2 | FV5-01 |
| FV5-06 | R | `closeReview`, `getInsights`, `summarizePerson`, `getPersonAnswers` resolvers (D-05) | `src/insight/resolvers/**`, `src/rovo/resolvers/**` | 3 | FV5-02…05 |
| FV5-07 | I/R | Automatic closing at `windowCloses`: implement the option chosen in D-02 (scheduledTrigger or event with impersonation) | `manifest.yml`, `src/shared/infrastructure/**` | 3 | FV5-03 + D-02 |
| FV5-08 | U | Open/Closed detail: filters, 4 KPIs, `Ratings by person`, `View answers`, distribution, themes, heatmap | `static/frontend/src/features/insights/**` | 2 | FV5-01 |
| FV5-09 | U | People and Details read-only; `Close review` button for HR admin only | `static/frontend/src/features/reviewDetail/**` | 2 | FV5-01 |
| FV5-10 | T | Tests for thresholds (3/3 and ≥3), KPIs and anonymity in aggregates | `__tests__` | 2 | FV5-02, FV5-03 |

---

### FV-6 — Rovo: suggestions, summaries, themes, heatmap and agent

**Goal:** real Rovo adapter and actions with guardrails. **Blocked by:** D-03, D-08.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV6-01 | C | Rovo action contracts and themes/heatmap DTOs; no rating/ranking DTO | `src/rovo/domain/ports.ts`, `src/shared/types/**` | 1 | — |
| FV6-02 | D | `guardrailRovoOutput.ts`: reject ratings, rankings, ordering of people, evidence outside the period and peer identity | `src/rovo/domain/services/guardrailRovoOutput.ts` + test | 2 | FV6-01 |
| FV6-03 | I | Real `RovoGateway`: `suggestEvidence`, `summarizePerson` + themes/context | `src/rovo/infrastructure/**` | 2 | FV6-01 |
| FV6-04 | R | `rovo:agent` / `action` actions going through `RovoGateway` and backend permissions; TODO(D-08) final prompts | `manifest.yml`, `src/rovo/resolvers/**` | 3 | FV6-02, FV6-03 |
| FV6-05 | U | `Summary by Rovo` panel with violet; no violet buttons | `static/frontend/src/features/insights/**` | 2 | FV6-01 |
| FV6-06 | T | Guardrails test (AI never scores) and test that the agent sees the necessary products | `__tests__` + report | 2 | FV6-02 |

---

### FV-7 — Demo packaging

**Goal:** seed data, link, video <5 min. **Blocked by:** D-07.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV7-01 | T | Define users, teams, work items, pages, PRs, goals and dates (D-07) | `docs/DEMO.md`, seed script | 1 | D-07 |
| FV7-02 | T | Create seed data in Jira/Confluence/Bitbucket/Goals | Demo environment | 2 | FV7-01 |
| FV7-03 | T | Demo walkthrough without console errors; screenshots and script | `docs/DEMO.md` | 3 | FV0…FV6 |
| FV7-04 | T | Install link + video <5 min before 2026-12-22 12:00 PST | Deliverable | 4 | FV7-03 |

---

### FV-8 — My results and person answers (nice to have)

**Goal:** own results and a full page of answers. **Blocked by:** D-05.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV8-01 | C | `MyResultsView`, `PersonAnswersView` DTOs (averages only in My results) | `src/shared/types/**` | 1 | D-05 |
| FV8-02 | D | `buildMyResults.ts` and `buildPersonAnswers.ts` with anonymity and 3/3 threshold | `src/insight/domain/services/**` + tests | 2 | FV8-01 |
| FV8-03 | R | `getMyResults`, `getPersonAnswers` resolvers | `src/insight/resolvers/**` | 3 | FV8-02 |
| FV8-04 | U | `My results` page (Closed only) with KPIs and Self vs Peers bars | `static/frontend/src/pages/MyResultsPage.tsx` | 2 | FV8-01 |
| FV8-05 | U | Answers page: breadcrumb, `Back to insights`, arrows, Peer A/B/C chips, `Summary by Rovo` | `static/frontend/src/pages/PersonAnswersPage.tsx` | 2 | FV8-01 |

---

### FV-9 — Cross-period Insights (nice to have)

**Goal:** comparison across closed reviews.

| ID | Lane | Task | Files / output | Wave | Depends on |
| --- | --- | --- | --- | --- | --- |
| FV9-01 | C | Comparison DTO (range, team, variations) | `src/shared/types/**` | 1 | FV5-01 |
| FV9-02 | D | `aggregateAcrossReviews.ts`: averages, % with evidence, completion, gap, themes rising/stable/falling | `src/insight/domain/services/**` + tests | 2 | FV9-01 |
| FV9-03 | R | `getCrossPeriodInsights` resolver | `src/insight/resolvers/**` | 3 | FV9-02 |
| FV9-04 | U | General Insights page with range selector and team heatmap | `static/frontend/src/pages/CrossPeriodInsightsPage.tsx` | 2 | FV9-01 |

---

## 11. Verification and report

Commands run when closing **each** slice:

```bash
npm run validate                       # typecheck + lint + tests + frontend typecheck/build
forge lint                             # manifest, scopes and egress
forge deploy -e david-dev              # if backend/manifest changed
forge install --upgrade --product jira # if scopes or egress changed
```

Mandatory slice report:

1. Acceptance criteria met / not met (one by one, with a link to this document).
2. Pending decisions: `D-xx, ...` or `none`.
3. How it is demonstrated in the demo (<5 min).
4. `npm run validate` and `forge lint`: result.

---

## 12. Open decisions

| ID | Decision | Blocks |
| --- | --- | --- |
| D-01 | Mechanism and text of the invitations on launch | FV-2 |
| D-02 | Automatic closing: scheduledTrigger vs event with impersonation | FV-5 |
| D-03 | Closed rule: absolute anonymity; calibration presentation pending | FV-5, FV-6 |
| D-04 | Origin of `managerAccountId` | FV-1, FV-2 |
| D-05 | Scope of `View answers` in the MVP | FV-4, FV-5, FV-8 |
| D-06 | Partial: HR group configurable by jira-admin; origin of teams pending | FV-1 |
| D-07 | Concrete seed data | FV-7 |
| D-08 | Rovo prompts/actions and multi-product compatibility | FV-3, FV-4, FV-6 |

The open comment on the Definition asks Elena Bastida and Leo Díaz to validate the scope: it is an invitation to confirm, not a closed decision.
