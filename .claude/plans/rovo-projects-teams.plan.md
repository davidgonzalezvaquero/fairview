# Rovo questions across projects and teams — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two new Rovo actions, `get-project-signals` and `get-team-overview`, that answer project and team questions from the data general Insights already computes, in words, without numbers or people.

**Architecture:** Each action is a thin resolver in `src/rovo/resolvers/` that confirms the actor (`resolveActionViewer`) and calls one domain service in `src/rovo/domain/services/`. The service receives the existing Insights use cases as function ports (`getCrossPeriodInsights`, `getInsights`, `getCrossPeriodThemes`), loads reviews one at a time, and maps their views to word-only DTOs. Delivered in two increments: projects (Tasks 1–2, deploy and try), then teams (Tasks 3–4, deploy and try).

**Tech Stack:** Forge (rovo:agent, action, function), TypeScript, Jest.

**Spec:** `.claude/plans/rovo-projects-teams.design.md`

## Global Constraints

- Range: `LAST_3_REVIEWS`, same scope as general Insights (`getCrossPeriodInsights` decides it).
- No number reaches the agent except `reviewsWithSignal` and `reviewsCompared` (count of reviews, not of people). No averages, deltas, `value`, `peopleCount`, `evidencePercentage`, accountId, personKey or person name.
- Groups under 3 people never appear (the views already return `null` / omit them; do not bypass).
- Level threshold mirrors `bandOfDelta`: delta ≥ +0.2 → `HIGHER`, delta ≤ −0.2 → `LOWER`, otherwise `SIMILAR`. Trend: change ≥ +0.2 → `RISING`, ≤ −0.2 → `FALLING`, otherwise `STABLE`.
- Reviews loaded sequentially (`for … of` + `await`), never `Promise.all` over reviews.
- Resolvers return `Result<T>`, call `assertNoPeerAuthorLeak` on the response, log with `logRejection` / `logFailure`.
- No new `any`. Agent copy in English.

## Review Focus

- Only one closed review in scope (cross-period `reviews` empty): projects must still come from that review → test `uses the visible closed reviews when cross-period has none` (Task 1).
- The same project under a renamed name in two reviews → grouped by `projectKey`, name from the latest → test `groups by project key and keeps the latest name` (Task 1).
- Manager whose reports span two teams asks "my team" → gets choices, never a merged answer → test `lists teams when there is more than one` (Task 3).
- Theme generation throws or exceeds the timeout → overview still answers with `themes: []` → test `answers without themes when they fail` (Task 3).
- Invented `teamId` → choices, never an error and never another team → test `ignores an unknown team` (Task 3).

---

### Task 1: `getProjectSignals` domain service

**Files:**
- Modify: `src/rovo/domain/entities.ts`
- Create: `src/rovo/domain/services/getProjectSignals.ts`
- Test: `src/rovo/domain/services/__tests__/getProjectSignals.test.ts`

**Interfaces:**
- Produces (in `entities.ts`):
  ```ts
  export interface ProjectSignalSummary {
    readonly projectName: string;
    /** Competency names, column order, where the latest review band is CLEARLY_LOWER or SLIGHTLY_LOWER. */
    readonly lowerCompetencies: readonly string[];
    /** Signal of the latest review where the project appears; 'NONE' when absent. */
    readonly latestSignal: ContextSignalKind;
    readonly reviewsWithSignal: number;
    readonly reviewsCompared: number;
  }
  export type ProjectSignalsActionResponse = {
    /** e.g. "Q2, Q3 and Q4 2026"; empty when no review. */
    readonly periods: string;
    readonly projects: readonly ProjectSignalSummary[];
  };
  ```
- Produces (in `getProjectSignals.ts`):
  ```ts
  export interface ProjectSignalsDependencies {
    readonly crossPeriod: (input: CrossPeriodInput) => Promise<Result<CrossPeriodInsightsView>>;
    readonly insights: (input: { reviewId: string; viewer: InsightViewer }) => Promise<Result<ReviewInsightsView>>;
    /** Closed reviews the viewer may see, newest first; fallback when cross-period has none. */
    readonly closedReviews: (viewer: InsightViewer) => Promise<Result<readonly { reviewId: string; reviewName: string }[]>>;
  }
  export const getProjectSignals: (viewer: InsightViewer, deps: ProjectSignalsDependencies) => Promise<Result<ProjectSignalsActionResponse>>;
  ```

- [ ] **Step 1: Write the failing tests** with fakes for the three ports (heatmaps built from `ProjectHeatmapView` literals):
  - `flags projects with lower competencies and signal`: 2 reviews; project ATL `CLEARLY_LOWER` in column `Delivery`, signal `POSSIBLE_CONTEXT_ISSUE` in both → `{ projectName: 'Atlas', lowerCompetencies: ['Delivery'], latestSignal: 'POSSIBLE_CONTEXT_ISSUE', reviewsWithSignal: 2, reviewsCompared: 2 }`.
  - `lists flagged projects first, then by name`: projects `Zeta` (signal) and `Alpha` (no signal) → order `['Zeta', 'Alpha']`.
  - `groups by project key and keeps the latest name`.
  - `uses the visible closed reviews when cross-period has none`: crossPeriod returns `reviews: []`, `closedReviews` returns one → `insights` called once with that id.
  - `skips reviews without project data`: `insights` returns no `projects` → `projects: []`, `ok: true`.
  - `returns no numbers but review counts`: `JSON.stringify(result)` does not match `/value|delta|peopleCount|evidencePercentage|accountId|personKey/`.
  - `passes FORBIDDEN through`: crossPeriod returns `FORBIDDEN` → same error.
  - `loads reviews one at a time`: `insights` fake records max concurrent calls → `1`.
- [ ] **Step 2:** `npx jest src/rovo/domain/services/__tests__/getProjectSignals.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** `getProjectSignals`. Reviews = cross-period `reviews` (oldest first) or, if empty, `closedReviews` (take up to 3, reverse to oldest first). For each, `insights` sequentially; collect `projects` heatmaps. Map rows by `projectKey`. `periods` = cross-period `periodsText` (empty string in the fallback).
- [ ] **Step 4:** run the test → PASS.
- [ ] **Step 5: Commit** `git add src/rovo/domain && git commit -m "Add project signals across reviews for the Rovo agent"`.

### Task 2: `get-project-signals` action, manifest and prompt (increment 1)

**Files:**
- Create: `src/rovo/resolvers/getProjectSignalsAction.ts`
- Modify: `manifest.yml`
- Test: `src/insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts` (it already mocks the cross-period SQL adapters)

**Interfaces:**
- Consumes: `getProjectSignals`, `ProjectSignalsActionResponse` (Task 1); `getCrossPeriodInsights` + `crossPeriodDependencies`; `getInsights` + `insightReadDependencies`; `listVisibleReviews` (filter `status === 'CLOSED'`, sort by `periodTo` desc) for `closedReviews`.
- Produces: `export const handler: (payload: unknown, context?: ActionContext) => Promise<Result<ProjectSignalsActionResponse>>`, same shape as `getReviewThemesAction.ts` (`runMigrations`, `resolveActionViewer`, `assertNoPeerAuthorLeak`, `logFailure` → `err('INTERNAL_ERROR', 'Unable to load project signals')`).

- [ ] **Step 1: Write the failing tests** in `crossPeriodEntryPoints.test.ts`:
  - `get-project-signals answers HR admin with names and words only`: `ok: true`, `projects[0].projectName` defined, `JSON.stringify` has no match for the private-id pattern used in that file nor `/value|delta|peopleCount/`.
  - `get-project-signals rejects a participant`: `FORBIDDEN`.
  - `get-project-signals takes the actor from the context only`: no context → `FORBIDDEN`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** the handler. In `manifest.yml`:
  - `action` `get-project-signals`, name `Get project signals`, `function: fairview-projects-action`, `actionVerb: GET`, no inputs, description `Returns projects with lower results or a context signal across recent closed reviews. Never ratings, numbers or names.`
  - `function` `fairview-projects-action` → `rovo/resolvers/getProjectSignalsAction.handler`.
  - Agent `actions:` add `get-project-signals`. Prompt: replace the "Questions about projects…" paragraph with:
    ```
    Questions about projects with lower results, problems or context issues are allowed: call get-project-signals.
    List flagged projects first, by name, with their lower competencies and in how many recent reviews they had a signal. Never give numbers other than that count.
    ```
    and add to the list: `- Projects with lower results or context issues across recent reviews: get-project-signals.` (change "three things" to "four things").
  - `conversationStarters`: replace `Is there a project with a possible context issue?` with `Which projects are causing the most problems?`.
- [ ] **Step 4:** `npm run validate` and `forge lint` → pass.
- [ ] **Step 5: Commit**, then deploy to `david-dev` (`npm run build:frontend && forge deploy -e david-dev --non-interactive`; the manifest adds modules, so if `forge install --upgrade` is requested, ask the user before running it). **Try with the user:** as HR admin with sample data, ask "Which projects are causing the most problems?".

### Task 3: `getTeamOverview` domain service

**Files:**
- Modify: `src/rovo/domain/entities.ts`
- Create: `src/rovo/domain/services/getTeamOverview.ts`
- Test: `src/rovo/domain/services/__tests__/getTeamOverview.test.ts`

**Interfaces:**
- Produces (in `entities.ts`):
  ```ts
  export type CompetencyLevel = 'HIGHER' | 'SIMILAR' | 'LOWER';
  export type GroupTrend = 'RISING' | 'STABLE' | 'FALLING';
  export interface TeamChoice { readonly teamId: string; readonly teamName: string }
  export type TeamOverviewActionResponse =
    | {
        readonly teamName: string;
        readonly periods: string;
        /** Latest review, question order; competencies without both averages are left out. */
        readonly competencies: readonly { readonly competency: string; readonly level: CompetencyLevel }[];
        /** Null with fewer than two reviews with a value. */
        readonly trend: GroupTrend | null;
        readonly themes: readonly { readonly title: string; readonly tone: ThemeTone; readonly trend: ThemeTrend }[];
      }
    | { readonly choices: readonly TeamChoice[] };
  ```
- Produces (in `getTeamOverview.ts`):
  ```ts
  export interface TeamOverviewDependencies {
    readonly crossPeriod: ProjectSignalsDependencies['crossPeriod'];
    readonly insights: (input: { reviewId: string; teamId?: string; viewer: InsightViewer }) => Promise<Result<ReviewInsightsView>>;
    readonly themes: (input: CrossPeriodInput) => Promise<Result<CrossPeriodThemesView>>;
    readonly themesTimeoutMs: number; // 12000 in production
  }
  export const getTeamOverview: (viewer: InsightViewer, teamId: string | undefined, deps: TeamOverviewDependencies) => Promise<Result<TeamOverviewActionResponse>>;
  ```

- [ ] **Step 1: Write the failing tests** with fakes:
  - `describes the only team without asking`: one team in `filters.teams`; team `Delivery` peers 3.6 vs scope 3.2 → `HIGHER`; `Execution` 3.0 vs 3.1 → `SIMILAR`; `Ownership` 2.8 vs 3.2 → `LOWER`; team row cell values `[3.0, 3.4]` → `RISING`; themes passed through as `{ title, tone, trend }`.
  - `lists teams when there is more than one` (no `teamId`) → `{ choices: [{ teamId, teamName }, …] }`, by name.
  - `ignores an unknown team` → choices.
  - `answers without themes when they fail`: `themes` rejects / exceeds `themesTimeoutMs: 10` → `themes: []`, `ok: true`.
  - `returns no numbers`: no match for `/value|delta|peersAverage|selfAverage|accountId|personKey/`.
  - `trend is null with one review`.
  - `passes FORBIDDEN through`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement.** Order: `crossPeriod({ range, viewer })` → choose team from `filters.teams` → `crossPeriod({ range, teamId, viewer })` for the team row (`teams.find(teamId)`) and `periodsText` → latest review id = last of `reviews` → `insights({ reviewId, teamId, viewer })` then `insights({ reviewId, viewer })` (sequential) → levels by competency `key` from `competencies` → `withTimeout(() => themes(...), themesTimeoutMs)` in try/catch; a hidden or failed result → `[]` (log with `logError`, no payload).
- [ ] **Step 4:** run → PASS.
- [ ] **Step 5: Commit.**

### Task 4: `get-team-overview` action, manifest, prompt and docs (increment 2)

**Files:**
- Create: `src/rovo/resolvers/getTeamOverviewAction.ts`
- Modify: `manifest.yml`, `docs/DECISIONS.md`, `docs/SLICES.md`, `docs/PENDING.md`, `docs/ARCHITECTURE.md` (Rovo actions list), `AGENTS.md` (line "Rovo agent … with three actions")
- Test: `src/insight/resolvers/__tests__/crossPeriodEntryPoints.test.ts`

**Interfaces:**
- Consumes: `getTeamOverview` (Task 3); `crossPeriodThemeDependencies` + `getCrossPeriodThemes`; `readActionInput(payload, 'teamId')`.
- Produces: `handler(payload, context?) => Promise<Result<TeamOverviewActionResponse>>`, error text `Unable to load the team overview`.

- [ ] **Step 1: Write the failing tests:** `get-team-overview answers a manager for their team only` (team of their reports, no other team in choices), `rejects a participant`, `returns no numbers or people` (same patterns as Task 3).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** the handler. `manifest.yml`: action `get-team-overview` (input `teamId`, string, optional, description `Team identifier, as returned by this action`; description `Returns strengths, areas to grow, trend and recurring themes of one team across recent closed reviews. Never ratings, numbers or names.`), function `fairview-team-action` → `rovo/resolvers/getTeamOverviewAction.handler`, agent action list, prompt line `- Strengths, areas to grow, trend and themes of a team: get-team-overview.` (now five things) plus `Describe a team only as a group; never mention or compare its members.`, conversation starter `What are my team's strengths and weaknesses?`.
  Docs: `DECISIONS.md` row and section D-22 (decided 2026-12-17, PM role `TODO(D-22)` open, D-11 checked); `SLICES.md` new FV-11 with the design's "Done when" as criteria; `PENDING.md` entry points to the design; ARCHITECTURE and AGENTS list five actions.
- [ ] **Step 4:** `npm run validate` and `forge lint` → pass.
- [ ] **Step 5: Commit**, deploy to `david-dev` as in Task 2. **Try with the user:** "What are my team's strengths and weaknesses?" as HR admin (expects choices), then pick a team.
