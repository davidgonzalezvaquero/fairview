# Plan: Fairview MVP (FV-2 → FV-7) with parallel subagents

**Sources:** [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26) · [Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) · `AGENTS.md` · `docs/SLICES.md` · `docs/SPECIFICATION.md` §10 · `docs/DECISIONS.md`
**Due:** 2026-12-22 12:00 PST (install link + video < 5 min)
**Complexity:** Large
**Parallelism between slices:** authorized by the user (2026-11-28) for the pairs in this plan.

## 0. How to run this plan (read first, spend little)

1. **One clean session per wave.** At the start: read only §0, §1 (status) and the wave at hand. Do not reread the repo; what is needed is here or in `.claude/plans/contracts/`. The Confluence Definition is consulted for any doubt and before designing or proposing decisions (AGENTS.md §0).
2. **Orchestrator (main session):** launches in a single message all the wave's tasks marked `∥`, waits, integrates, runs the wave's verification and updates the table in §1. Nothing else.
3. **Prompt for each subagent (short template):**
   > Run task `<ID>` of `.claude/plans/fairview-mvp.plan.md`. Read only the task card, the contract `.claude/plans/contracts/<block>.md` and the files listed under "Reads". Look up code with `codebase-memory-mcp` (`search_graph`, `get_code_snippet`) instead of reading whole files. Write only under "Owns". Validate with the card's command. Answer in ≤ 15 lines: files touched, criteria covered, TODOs/decisions.
4. **Models:** `domain-impl` and `ui-impl` → `sonnet` (already in their frontmatter). `architect`, `reviewer`, `security` → also `sonnet` unless a wave marks `opus`. Documentation spikes → `general-purpose` with `model: sonnet`.
5. **Collisions:** a single owner per wave of `src/shared/types/**`, `src/app/resolvers.ts`, `manifest.yml`, `static/frontend/src/app/**`. Same working tree (no worktrees). In parallel waves each agent validates only its own: `npx jest <path>` and `npx eslint <files>`; the full `npm run validate` is run by the orchestrator when closing the wave.
6. **Never without the user's confirmation:** `git commit/push`, `forge deploy`, `forge install`, writes to the Atlassian site (seed data).

## 1. Status

| Wave | Content | Status |
|---|---|---|
| W0 | Preflight + spikes D-10 and D-08 | done |
| W1 | Contracts FV-2 + FV-3 | done |
| W2 | Implementation FV-2 ∥ FV-3 | done (validate OK, not tested on the site) |
| W3 | Resolvers + UI wiring FV-2/FV-3 | done (validate OK, forge lint without errors; not tested on the site) |
| W4 | Block 1 closing (validate, review, security, browser) | done (2026-11-29: also tested deployed without tunnel; D-12 applied, no commit) |
| W5 | Contracts FV-4 + FV-6a (+ spike S3) | done (2026-11-29: `contracts/block2.md`; validate OK; TWG tested in david-dev; before W6 install the dependencies from `block2.md`) |
| W6 | Implementation FV-4 ∥ FV-6a | done (2026-11-29: frontend and lint OK; 3 `typecheck` errors and 2 tests fail only in `answer/resolvers`, W7; A-TWG not migrated, see D-10; not tested on the site) |
| W7 | Resolvers + wiring FV-4/FV-6a | done (2026-11-29: validate OK, forge lint without errors; major bump due to scope `read:page:confluence`, requires `forge install --upgrade`; panel seen only with a fake bridge; not tested on the site, no commit) |
| W8 | Block 2 closing | done (2026-11-29: tested deployed in david-dev, panel, links and Rovo action OK; `security` without blockers; `reviewer` NOT APPROVED: (1) more than 5 new links in one save deletes them all, `resolveAnswerEvidence.ts:67` + `sendAnswer.ts:38-48`; (2) a rejected link also removes the valid ones; (3) canonical URL different from the draft's, `resolveAnswerEvidence.ts:66-73`, not reproduced on the site. Missing: agent prompt (invents ids), `Submit`, Self. Failures 1-3 and the prompt fixed afterwards (validate OK, 294 tests; no commit). Deployed and tested: 7 new links in batches, `Submit` and agent OK; `reviewer` APPROVED. Untested: Self, Bitbucket, Goals, rejection/renaming on the site; the agent still fails a first attempt with an invented id) |
| W9 | Contracts FV-5 + FV-6b | done (2026-11-30: `contracts/block3.md`; validate OK, 306 tests; cross-checked against the Definition. D-13 to D-17 closed by the user; heatmap: cut it if on Dec 15 it does not work) |
| W10 | Implementation FV-5 ∥ FV-6b | done (2026-11-30: I-D, I-I, I-U, S-D, S-I, P0 and readers as the app; validate OK; `forge lint` without errors; W10 neither deployed nor tested on the site. Separately, commit `80a1345`: names via Jira REST and Teamwork Graph retries, tested in `david-dev`) |
| W11 | Resolvers + wiring FV-5/FV-6b | done (2026-11-30: R3 and U3; validate OK; `forge lint` without errors, warns of a major version; UI seen only with a fake bridge; not tested on the site) |
| W12 | Block 3 closing | done (2026-11-30: deployed 11.8.0 in `david-dev` and tested; People at 420 px fixed; calibration noted in the Definition; commit). Earlier detail: 2026-11-30: (1)-(9) fixed locally, `validate` OK (486 tests), `forge lint` without errors; no commit or deploy. `reviewer` and `security` NOT APPROVED: calibration in Open allows attributing peer answers by difference (`getInsights.ts:61`); fixed (user's decision: calibration only in Closed), pending a recheck with `security`. Unfixed warnings: `closeReview` answers with an error if `buildDetail` fails after closing; the summary's `context` signal is calculated over the whole review and projects `asApp`; the guardrail does not filter comparisons or `4/10`; the anonymity guard does not detect `assignmentId`/`answerId`; History: tested in `david-dev` (2026-11-30) with the review `Demo (simulated)`, made-up answers (do not show without permission): Insights, `View answers`, project filter, themes, heatmap, calibration, `Close review` and 5 summaries OK; Rovo actions respond (only views without data). To fix: (1) panel shows `A · 3` and `A:` instead of `Peer A`; (2) inline style blocked by CSP; (3) a bare `Self:` without a comment; (4) `mostly X` themes with tied projects; (5) distribution rounds the average without a decimal (two 3.5 fall into 3 and 4); (6) it is cut off at 420 px; (7) the summary repeats the expression `Context notes` from the prompt (D-08); (8) `createdBy` in `ReviewDetailView` carries an accountId (user's decision pending); (9) modals invisible in `npm run dev`. Unverified: team filter, `retryCount`, themes latency against 25 s, manager permissions |
| W13 | FV-7 demo (∥ FV-8 if there is margin) | in progress (2026-11-30: D2 as a draft in `docs/DEMO.md`, not rehearsed or committed; `validate` OK, `forge lint` without errors (warns of major). D1 and D3 pending the user's decisions: accounts that answer, seed data, recording environment. Cassi, Alana and Max already share issues in the period; David, Alvaro and Elena have none). User (2026-11-30): no video or Devpost (the team does it by hand), seed data yes, production not yet, fix what was detected. Done locally, no commit or deploy: the app no longer opens on `Insights`. Pending: TWG test on other users (D-10), seed data, decide `Insights` (FV-9). `security` reviewed the calibration: the Open fix holds, but in Closed a single read can attribute a peer label (`buildCalibration.ts`), pending a decision. Afterwards: calibration only with participation (done, `validate` OK, no commit). D-10 probe in `david-dev` 11.11.0 (temporary copy in the scratchpad, `git worktree`; remove it): the graph gives David's and Elena's issues (22/22 and 4/4 from Jira) and 0 for Cassi, Alana and Max (Jira: 10, 30, 31); pages yes for all. Cause unknown (old issues?): repeat after creating the 9 seed issues in `MC` (unconfirmed). The user created a second Jira Team (Cassi, Alana, Max out of the first). Created `MC-62`..`MC-70`; the graph returns all of them (recent issues: 100% of Jira's; old sample ones, no) → migrate issues and comments to TWG; pages stay in CQL. Probe removed and `david-dev` redeployed with today's changes. Pending: A-TWG migration, 4 seed reviews with simulated answers (authorized), `Insights` FV-9 afterwards; the user says they see nothing: confirm which screen. Done afterwards (2026-11-30, `david-dev` 11.16.0, no commit): A-TWG migrated (`validate` OK, 489 tests; saving 2.7–4 s on the site) and seed data loaded with temporary code now removed (`Q3 2026 results`, `Q4 2026 results`, `Q4 check-in`, `Draft check`, all `(simulated)`; a duplicate Draft `Q4 2026 results (simulated)` is left over). Teams: `Fairview Demo Team` and `Fairview Demo Team C`. Open: the wizard only lists the HR admin's teams; the Definition does not cover calibration only with participation; `1 shared work items` (plural); A-TWG limits (50 issues per list, undocumented order). Afterwards: plurals fixed (`validate` OK, 490 tests; not deployed), calibration noted in the Definition and commit of everything. Reasons already saved keep the old plural |
| W14 | Contract FV-9 (cross-period Insights) | contract ready in `contracts/block4.md`, `typecheck` OK, no commit; the user's answers to Q1–Q15 are missing before W15 (2026-11-30: requested by the user before closing FV-0…FV-7. Plurals deployed in `david-dev` 11.17.0. The Definition's wireframes artifact cannot be read and there is no PNG for this screen: provisional English texts) |
| W15 | Implementation FV-9 (D ∥ U) | done (2026-11-30: Q1–Q15 accepted, D-18; no commit) |
| W16 | Resolver, wiring and closing FV-9 | in progress (commit `77f27dd`, deployed `david-dev` 11.18.0 and tested as HR: the screen, the range and the team filter load in ~1 s. `Test 2` (Closed, no answers, 2027 period) is the most recent: empty KPIs and hidden themes, so themes and their latency remain untested; `Demo (simulated)` also comes out. User's decision (2026-11-30): do not delete; when development ends the app is uninstalled and reinstalled and tested from scratch. Test the themes then, with at least two closed reviews with comments about 3 or more people. Visual tests with Playwright (`david-dev` 11.19.0): fixed the heatmap at 1024 px and the `Reviews` menu from the detail. Before: 2026-11-30: `validate` OK, 537 tests; `forge lint` without errors; `reviewer` and `security` APPROVED, including calibration. Missing: commit, deploy and test in `david-dev` (latency of `Last 2 years` and themes against 25 s, not measured). Texts confirmed by the user (2026-11-30): headers `Competency`, `Team`, `Review`, `Period`. A manager with nobody in closed reviews sees an error when opening the app. W14: Q1–Q15 answered) |

Target calendar: block 1 (W0–W4) Nov 28–Dec 3 · block 2 (W5–W8) Dec 4–9 · block 3 (W9–W12) Dec 10–15 · W13 Dec 16–19 · video and margin Dec 20–22.

## 2. Decisions applied (2026-11-28)

| ID | Decision | Effect on the plan |
|---|---|---|
| D-01 | No notifications: on launch, the tasks appear in **My reviews** | `launchReview` only changes state and sets `launchedAt` |
| D-02 | Hourly `scheduledTrigger` that closes by `windowCloses` date | FV-5: trigger without user context; only state transition + summaries |
| D-03 | Calibration = aggregates only (groups ≥ 3), never authors | FV-5 |
| D-05 | `View answers` = panel inside Insights; full page in FV-8 | FV-5 |
| D-08 | Partly confirmed (2026-11-29): Forge LLM under "by Rovo" in suggestions and summaries; suggestions from Jira, Confluence, Bitbucket and Goals; agent chat only with actions. Manual links: the period is verified only in the site's Jira/Confluence | W5 adds the spike S3 (Bitbucket, Goals, LLM in a resolver); G-I uses the LLM |
| D-10 | Accepted (2026-11-28): work items and comments via Jira REST, pages via Confluence CQL (`asUser`, per period), goals with curated TWG queries without a period filter. No registration or trigger. Detail in `contracts/spike-d10.md` | FV-2: no `provisioning/**`; R1 adds the spike's scopes |
| D-04 | Revised (2026-11-28): the manager stays unresolved in the MVP; their exclusion is covered with tests and explained in the demo | A-I removes the manager persisted query |
| D-07 | Demo period inside the real content (proposal: Oct–Dec 2026), after checking its dates | W13; replaces Jan–Mar 2027 |
| D-11 | Open (text of `Review rules`) | Does not block; left empty |

## 3. Patterns to imitate

| Category | Source | Pattern |
|---|---|---|
| Use case | `src/assignment/domain/services/assignPeers.ts` | Pure async function with `dependencies` injected per port |
| Ports | `src/assignment/domain/ports.ts`, `src/review/domain/ports.ts` | Interfaces per entity; no Forge |
| Resolver | `src/review/resolvers/removePeer.ts` + `src/identity/resolvers/guardHrAdmin.ts` | Reduce `context`, role guard, `Result<T>`, `console.error` before `err` |
| Registration | `src/app/resolvers.ts` | Map `functionKey → handler` |
| SQL | `src/review/infrastructure/sqlReviewRepository.ts`, `src/shared/infrastructure/sql/schema.ts` | One query per statement, idempotent DDL |
| TWG | `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` | Operation `Fairview_<Op>`, test with a fake fetch |
| Tests | `src/assignment/domain/services/__tests__/assignPeers.test.ts` | Jest, fake ports, `__tests__` next to the service |
| UI | `static/frontend/src/features/reviewDetail/**`, `components/LabeledField.tsx` | Component ≤ 100 lines, `cssMap` in the same `.tsx`, hooks + ports |

---

**Added on 2026-11-29 (confirmed by the user):** in W6, task `A-TWG · domain-impl`: move the signals of `src/assignment/infrastructure/**` (FV-2) to Teamwork Graph according to the result of the test on the site. It shares no files with the other W6 tasks.

---

## Block 1 — FV-2 ∥ FV-3

### W0 — Preflight and spikes (all ∥)

**P0 · orchestrator** — Ask for confirmation to commit the pending FV-1 changes (`git status`). Without a commit W2 is not launched.

**S1 · general-purpose (sonnet) · read-only** — Spike D-10.
- Question: how does the app obtain collaboration signals (shared work items, cross comments, co-edited pages, shared goals) and the `reports-to` manager **without manual steps by the reviewer**?
- Investigate in the Forge/Teamwork Graph docs: (a) standard TWG GraphQL queries without prior registration; (b) registering `cypher-queries` from a lifecycle trigger `avi:forge:installed:app` with `asApp()`; (c) declaring them in the manifest if that support exists; (d) calculating the signals with Jira/Confluence REST (JQL per period) as plan B.
- Output: `.claude/plans/contracts/spike-d10.md` (≤ 60 lines): recommended option, exact scopes, call example, limits. It writes no code.

**S2 · general-purpose (sonnet) · read-only** — Spike D-08.
- Confirm in the docs: `action` module (inputs, `function`, `actionVerb`), link `rovo:agent.actions`, user context in the action, and whether a resolver can generate text with an LLM (e.g. Forge LLM API) for "Suggested by Rovo" and "Summary by Rovo" from the UI.
- Output: `.claude/plans/contracts/spike-d08.md` (≤ 60 lines): valid manifest fragment, handler signature, what goes through the agent and what through the backend, scopes.

**W0 verification:** both files exist; the orchestrator updates §2 and `docs/DECISIONS.md` with the result.

### W1 — Contract (a single agent)

**C1 · architect** — Contracts for FV-2 and FV-3 together (single owner of types).
- Reads: this plan §2, `spike-d10.md`, `src/shared/types/{api,domain}.ts`, `src/{assignment,review,answer}/domain/{entities,ports}.ts`.
- Owns: `src/shared/types/**`, `src/{assignment,review,answer}/domain/{entities,ports}.ts`, `.claude/plans/contracts/block1.md`.
- Does: DTOs `LaunchReviewRequest/Response`, `MyAssignmentsView` (card per Open review, pending tasks, status `Not started`/`x of N answered`, no submitted ones), `AssessmentFormView` (role `Self|Peer`, `Anonymous to X`, deadline, questions, saved answers, resume index), `SaveAnswerRequest`, `SubmitAssignmentRequest`. Ports `AnswerRepository`, `CollaborationSignalsGateway` according to S1. `block1.md` = table of W2/W3 tasks with exact files and signatures.
- Validates: `npm run typecheck`.

### W2 — Implementation (∥, 6 agents)

**A-D · domain-impl** — FV-2 domain.
- Owns: `src/assignment/domain/services/**`, `src/review/domain/services/launchReview.ts` + tests.
- Does: readable reason with the 4 signals (omit those with value 0, e.g. `"14 shared work items · 22 comments"`); `Peer A/B/C` labels in **stable random order** per person (deterministic shuffle seeded with `reviewId+revieweeId`, not by score); `launchReview` (Draft→Open only, sets `launchedAt`, no way back).
- Tests: limit 3, fallback to the lowest-load team, own/manager exclusion, reason, stable labels not ordered by score, launch only from Draft.
- Validates: `npx jest src/assignment src/review`.

**A-I · domain-impl** — FV-2 infrastructure.
- Owns: `src/assignment/infrastructure/**`, `src/review/infrastructure/sqlReviewRepository.ts` (launch methods only), `src/participant/infrastructure/**` (manager only).
- Does: real signals gateway within `periodFrom..periodTo` according to `spike-d10.md`; persistence of OPEN state; in `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` remove the manager persisted query (invalid `queryKey` and a `catch` that hides the error) and return the manager unresolved (D-04).
- Validates: `npx jest src/assignment/infrastructure src/participant/infrastructure`.

**A-U · ui-impl** — FV-2 UI.
- Owns: `static/frontend/src/features/reviewDetail/**`.
- Does: `Launch review` enabled in Draft with an ADS confirmation modal; after launching, open Insights (empty state `No insights yet` until FV-5); show the peer's `reason` (chip tooltip).
- Validates: `npx eslint static/frontend/src/features/reviewDetail`.

**B-D · domain-impl** — FV-3 domain.
- Owns: `src/answer/domain/services/**` + tests.
- Does: `saveAnswer` (rating 1–5, optional comment, `updatedAt`, only the assignment's reviewer, only an Open review), `submitAssignment` (all answered), `resumeAtFirstUnanswered`, `buildMyAssignments` (hides submitted ones). Evidence optional in Self.
- Validates: `npx jest src/answer`.

**B-I · domain-impl** — FV-3 infrastructure.
- Owns: `src/answer/infrastructure/**`.
- Does: `SqlAnswerRepository` (upsert by `assignmentId+questionId`), reading the user's assignments.
- Validates: `npx jest src/answer/infrastructure`.

**B-U · ui-impl** — FV-3 UI.
- Owns: `static/frontend/src/features/{myReviews,answerForm}/**`, `static/frontend/src/pages/{MyReviewsPage,AssessmentPage}.tsx`.
- Does: My reviews cards with `Start`/`Continue`; one question per screen form, progress bar, `Self` labels and deadline, scale `Far below · Below · Meets · Above · Far above`, comment, autosave (debounce in a hook), Continue at the first unanswered. Texts from `docs/wireframes/*.ocr.txt`. Uses a fake adapter of the port.
- Validates: `npx eslint static/frontend/src/features/myReviews static/frontend/src/features/answerForm static/frontend/src/pages`.

### W3 — Wiring (∥, 2 agents)

**R1 · domain-impl** — Resolvers FV-2 + FV-3 and registration.
- Owns: `src/{assignment,review,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` (S1's scopes via Forge tools, install trigger if applicable).
- Does: `launchReview` (HR admin), `getMyAssignments`, `getAssessment`, `saveAnswer`, `submitAssignment` (reviewer permission); `Result<T>`, no exceptions.
- Tests: permission denied returns `err`; no response includes peers' `reviewerId`.
- Validates: `npm run typecheck && npx jest`.

**U1 · ui-impl** — Frontend wiring.
- Owns: `static/frontend/src/{ports,adapters,app}/**`.
- Does: ports + `@forge/bridge` adapters for the new resolvers; `My reviews` and form routes in `App.tsx`.
- Validates: `npm --prefix static/frontend run validate`.

### W4 — Block closing (orchestrator)

1. `npm run validate` and `forge lint`; if they fail, a `domain-impl`/`ui-impl` with the exact error.
2. ∥ `reviewer` and `security` over `git diff` (prompt: "review only the diff, ≤ 20 lines, only findings with file:line").
3. With confirmation: `forge deploy -e development` (+ `forge install --upgrade` if there are scopes). Check in the browser against `docs/wireframes/` and a clean console.
4. Update `docs/SLICES.md` (FV-2/FV-3 criteria) and §1 of this plan. Propose a commit.

---

## Block 2 — FV-4 ∥ FV-6a

### W5 — Contract
**C2 · architect** — Reads `spike-d08.md`, `block1.md`. Owns `src/shared/types/**`, `src/{evidence,rovo}/domain/{entities,ports}.ts`, `contracts/block2.md`. DTOs `Evidence` (JIRA|CONFLUENCE|BITBUCKET|GOAL|LINK, mandatory url), `SuggestEvidenceRequest/Response`, port `RovoGateway.suggestEvidence`, contract of the Rovo action. Validates `npm run typecheck`.

### W6 — Implementation (∥, 5 agents)
- **E-D · domain-impl** — `src/evidence/domain/services/**`: `validateEvidence` (Peer + score 1 or 5 ⇒ ≥ 1 evidence; types; URL), `filterEvidenceByPeriod`. `src/insight/domain/services/anonymizePeerAnswers.ts` (no `accountId`, hidden if < 3 of 3). Required tests. Validates `npx jest src/evidence src/insight`.
- **E-I · domain-impl** — `src/evidence/infrastructure/**`: persistence of Evidence. Validates `npx jest src/evidence/infrastructure`.
- **E-U · ui-impl** — `static/frontend/src/features/answerForm/evidence/**`: `Suggested by Rovo` panel (violet), checkbox + linked title (`target="_blank" rel="noopener noreferrer"`), `+ Add evidence by link`, `Anonymous to X` label, `Next` blocked on 1/5 without evidence, green confirmation. Validates eslint of the folder.
- **G-D · domain-impl** — `src/rovo/domain/services/guardrailRovoOutput.ts` + tests (rejects numeric scores, rankings, ordering of people, out-of-period evidence, peers' identities). Validates `npx jest src/rovo`.
- **G-I · domain-impl** — `src/rovo/infrastructure/**`: `RovoGateway.suggestEvidence` according to S2 (TWG/REST filtered by period; LLM only if S2 confirms it). Validates `npx jest src/rovo/infrastructure`.

### W7 — Wiring (∥)
- **R2 · domain-impl** — `src/{evidence,rovo,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` (`action` modules and their link to `rovo:agent`): `suggestEvidence`, `saveAnswer` with evidence validation, Rovo action `suggest-evidence` with permissions. Audit test: no response contains a peer author's `accountId`.
- **U2 · ui-impl** — evidence ports/adapters and mounting the panel in the form.

### W8 — Block closing
Same as W4. `security` is mandatory (anonymity and evidence).

---

## Block 3 — FV-5 ∥ FV-6b

### W9 — Contract
**C3 · architect** — Owns `src/shared/types/**`, `src/insight/domain/{entities,ports}.ts`, `contracts/block3.md`. DTO `ReviewInsightsView` (team/project filters, 4 KPIs, `Ratings by person` with `Self`, `Peers avg`, `Gap`, `Evidence`, inline `View answers` panel (D-05), distribution, themes, heatmap with context signal, aggregate-only calibration ≥ 3 (D-03)), peers' evidence never one by one: only how many answers carry it (D-03, decision of 2026-11-30), `PersonSummary`, `CloseReviewRequest`. **This DTO is frozen before W10** because FV-6b consumes it.

### W10 — Implementation (∥, 5 agents)
- **I-D · domain-impl** — `src/insight/domain/services/{aggregateReview,closeReview,buildThemesAndHeatmap,buildCalibration}.ts` + tests (3/3, ≥ 3 people, KPIs, no authors).
- **I-I · domain-impl** — `src/insight/infrastructure/**`: aggregate queries and `PersonSummary`.
- **I-U · ui-impl** — `static/frontend/src/features/insights/**`: KPIs, table, View answers panel, distribution, themes, heatmap; People/Details read-only and `Close review` (HR).
- **S-D · domain-impl** — `src/rovo/domain/services/{summarizePerson,detectThemes}.ts` + tests, going through `guardrailRovoOutput`.
- **S-I · domain-impl** — `src/rovo/infrastructure/**`: summaries and themes according to S2.

### W11 — Wiring (∥)
- **R3 · domain-impl** — `src/{insight,rovo}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml`: `getInsights` (HR everything, manager only their team), `closeReview` (HR), hourly `scheduledTrigger` for closing by date (D-02) that generates `PersonSummary`, Rovo actions for summary/themes/heatmap.
- **U3 · ui-impl** — insights ports/adapters; `Summary by Rovo` panel (violet, no violet buttons).

### W12 — Block closing
Same as W8.

---

## Block 4 — FV-7 (∥ FV-8 if there is margin)

### W13
- **D1 · orchestrator (with confirmation)** — Credible seed data on the site according to `docs/SEED_DATA.md`, with the demo review's period inside the range of the graph's real data.
- **D2 · general-purpose (sonnet)** — Demo script < 5 min in `docs/DEMO.md` covering: create review → explained assignment → launch → self → peer with mandatory evidence → close → insights → Rovo agent.
- **D3 · orchestrator** — Full walkthrough in the browser without console errors; `forge deploy -e production` and install link (with confirmation).
- ∥ **FV-8** (only if W12 closed before Dec 16): same wave pattern with `contracts/block4.md`.

## Validation per closing wave

```bash
npm run validate
forge lint
```

## Risks

| Risk | Prob. | Mitigation |
|---|---|---|
| REST/CQL signals: many calls per candidate (rate limits and timeout not measured) | Medium | Bound candidates and pages; measure in W4 |
| S2: a resolver cannot generate text with an LLM | Medium | Suggestions from TWG/REST; summaries and themes only via the Rovo agent with actions |
| Site without `reports-to`: manager exclusion not demonstrable | Medium | Assume it in the demo; rule covered by tests |
| Two agents edit the same file | Low | Single owner per wave (§0.5) |
| Visual defects not detected by `validate` | Medium | Browser against PNG at each block closing |

## Acceptance
- [ ] FV-2…FV-7 criteria from `docs/SLICES.md` met
- [ ] `npm run validate` and `forge lint` clean at each closing
- [ ] `security` without anonymity findings
- [ ] Demo and install link before 2026-12-22 12:00 PST
