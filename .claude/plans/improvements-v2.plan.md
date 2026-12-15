# Plan: Improvements v2

**Source**: [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) · decisions in `docs/DECISIONS.md` ("Improvements v2 (2026-12-12)") · screenshots in `docs/wireframes/v3/` · pending items in `docs/PENDING.md` §4
**Complexity**: Medium (almost all frontend; one backend task)
**Due**: Codegeist, 2026-12-22 12:00 PST

## How to use this plan (to spend as little as possible)

- **One new session per task (S1…S9)**, in the order of the table. Start with `/clear` and paste the base prompt.
- **Sonnet** model (`/model sonnet`) on all of them. No subagents, except `reviewer`/`security` in S5 and S9.
- **Do not reread Confluence or Figma**: what is needed is here and in `docs/wireframes/v3/*.png`. Go back to Confluence only if you find a contradiction.
- Read **only the files listed** in the task. Use `codebase-memory-mcp` (`search_graph`, `get_code_snippet`) before opening whole files.
- When finishing each task:
  1. `npm run validate` and `forge lint`.
  2. Visual review with Playwright against the indicated PNG. First, check that `forge tunnel` is running.
  3. Commit in English, in the style of `git log`: an imperative sentence and `(Improvements v2 §NN)`.
  4. Mark the task `[x]` here and its row in `docs/PENDING.md` §4.

**Base prompt** (replace `Sx`):

> Run task Sx of `.claude/plans/improvements-v2.plan.md`. Read only that task, the "Common rules" and the files it lists. When done, validate, review in the browser, commit and mark the task.

## Common rules

- **White background**: `app/App.tsx` paints no background (`transparent`) and Jira's white shows. Containers **with a border**. Do NOT apply v2 §02: the screenshots have the gray, ignore it.
- **Breadcrumbs**: only the parent page, with its menu name (`Performance reviews`, `Pending reviews`), on all detail pages.
- Each Figma frame has the image of the current app on top. If in doubt about what changes, compare the two (nodes in `docs/wireframes/v3/README.md`).
- Rovo with the **ADS AI style**: `color.background.discovery` + `color.border.discovery`; inner cards on `elevation.surface`. The brand violet only in charts.
- UI texts **exactly** as in v2 (quoted in each task). Do not invent texts; if one is missing, `TODO` + question.
- `cssMap` in the same `.tsx`; no `any`; no hex outside the palette module; components of ~100 lines.
- `@atlaskit/icon/core/*` is CommonJS: wrap it with `atlaskitIcon` (`features/reviewWizard/components/atlaskitIcon.ts`) or the app goes blank. `validate` does not detect it: check it in the browser.
- **New dependencies** (`@atlaskit/dynamic-table`, `@atlaskit/logo`): install them in `static/frontend` only in the task that needs them and name them in the commit. Measure `npm run build:frontend` before and after.
- Git: no `git add -A`, `git checkout` or `git stash`. Add only your paths, without attribution lines. Push only if the user asks.
- **Never deploy without confirmation** (`forge deploy -e david-dev`). Do not launch or close test reviews without permission.
- The hooks ask for data before the first edit of each file: provide it and retry.
- If a task changes assignment, anonymity, thresholds, evidence or states, review `Review rules` (D-11). None in this plan should.

## Patterns to follow

| Category | Source | Pattern |
|---|---|---|
| Page header | `static/frontend/src/components/PageHeader.tsx` | Breadcrumbs, title and actions on the right (P-6) |
| Tables | `static/frontend/src/components/DataTable.tsx` | Own table, not `DynamicTable`; S4 decides for S4 and S6 |
| Remembered UI state | `static/frontend/src/hooks/useRememberedToggle.ts` | Local persistence by key |
| Autosave | `static/frontend/src/features/answerForm/use-cases/createAnswerSaver.ts` | The debounce and `SaveState` (`idle`/`saving`/`saved`/`error`) already exist |
| Rovo | `static/frontend/src/components/RovoLabel.tsx` | `Suggested by Rovo` label |
| Empty state | `static/frontend/src/features/reviewDetail/components/DraftInsights.tsx` | `@atlaskit/empty-state` with the brand illustration |
| Resolvers (S5 only) | `src/*/resolvers` | `Result<T>`, `console.error` before returning the error, no per-item queries |

## Tasks

| # | v2 block | Size | Status |
|---|---|---|---|
| S1 | 07 Evaluation form | M | [x] |
| S2 | 04 Wizard (without Rovo) + 05 Launch modal | M | [x] |
| S3 | 04 Rovo in modal (Questions step) | M | [x] |
| S4 | 06 Detail: header, Draft People, Insights without selectors | M | [x] |
| S5 | 06 Empty peers tooltip (investigate) | S–M, backend | [x] |
| S6 | 03 Reviews list: order and filters | M | [x] |
| S7 | P-1 Rovo with AI style in Insights | S | [x] |
| S8 | 01 Empty states | S–M | [x] |
| S9 | Closing: review, docs and flow check | S | [x] |

S2 and S3 touch the same folder (`reviewWizard`): they go one after the other. S6 depends on S4's table decision. The rest is independent.

Frontend paths are relative to `static/frontend/src/`.

---

### S1 — Evaluation form (v2 §07) · screenshot `07-answer-form.png`

**Files**: `features/answerForm/AssessmentForm.tsx`, `components/FormActions.tsx`, `components/QuestionStep.tsx`, `components/QuestionCard.tsx`, `evidence/EvidencePanel.tsx`, `evidence/EvidenceItem.tsx`, `evidence/EvidenceSourceLabel.tsx`, `evidence/evidenceTypeLabel.ts`, `evidence/EvidenceStatus.tsx`.

1. **Remove `Save`** in `FormActions.tsx`. The `Saving…`/`Saved` state already exists next to the actions: leave it. If `navigation.save` is not used elsewhere, delete it.
2. **Autosave error**: with `saveState.kind === 'error'`, show `Couldn't save your changes. Check your connection and try again.` as an error `SectionMessage` below the card (see point 5).
3. **Split**: question 2/3 and evidence 1/3 (grid `2fr 1fr`; one column on narrow screens).
4. **Evidence column**: background `color.background.discovery`, border `color.border.discovery` and `radius.large`. The inner cards on `elevation.surface` with a border.
5. **Messages** (`SectionMessage` for evidence 1/5, success and error): below the question card and with the same width, neither inside nor above.
6. **Icon per type**, next to the type label:
   - Jira, Confluence and Loom: ADS logos (`@atlaskit/logo`, size `xsmall`).
   - Comments: `@atlaskit/icon/core/comment` wrapped with `atlaskitIcon`.
   - Other types: no icon.

   Map from `evidenceTypeLabel.ts`.
7. **Label**: the full type (`Jira work item`, `Confluence page`, `Loom video`, `Jira comment`) · key · and status, date or duration **only if the DTO already carries them** (`Done Nov 28`, `6 min · Nov 14`). Whatever is missing is noted in `PENDING.md` §4: no backend is added in this task.

**Verify**: an open form, at 1440 and 800 px, against `07-answer-form.png` (ignoring the Save button in the screenshot).

### S2 — Wizard and launch modal (v2 §04 without Rovo, §05) · screenshots `04-wizard-details.png`, `04-wizard-people.png`, `05-launch-modal.png`

**Files**: `features/reviewWizard/ReviewWizard.tsx`, `features/reviewWizard/hooks/useReviewWizard.ts`, `components/WizardSteps.tsx`, `components/DetailsStep.tsx`, `components/PeopleStep.tsx`, `components/TeamCard.tsx`, `components/ScrollArea.tsx` (only if PeopleStep uses it), `components/PageHeader.tsx`, `features/reviewDetail/components/LaunchReviewModal.tsx`.

1. **Header**: `Cancel` · `Back` · `Next` in the `PageHeader` actions, level with the title `New performance review`. Remove the buttons at the bottom.
   - `Back` (default appearance) appears only in steps 2 and 3 and goes back without losing what was entered.
   - In step 3: `Cancel` · `Back` · `Save review` (screenshot `04-wizard-questions.png`).
   - Breadcrumbs: `Performance reviews` (before, `Reviews / New review`).
   - Questions step: `Draft questions with Rovo` with the sparkle icon and `Add question` with `+` (the icons wrapped with `atlaskitIcon`).
   - Selected team card: blue background and border (`color.background.selected`, `color.border.selected`).
2. **Stepper**:
   - Not visited: number and name in gray.
   - Past: blue number and name in the default text color.
   - Current: blue number; it is the **only** step with the name in blue.
3. **Details**:
   - Name placeholder: `e.g. Q1 2027 Engineering review`.
   - `From`/`To` and `Opens`/`Closes` in pairs, with a fixed width (~200 px) and not stretching.
4. **People**: the team grid without its own scroll (the page scrolls) and cards aligned at the top, with the same height in each row.
5. **Launch modal**: the order is title · paragraph · warning `SectionMessage` · buttons.

**Verify**: the 3 steps (`04-wizard-details.png`, `04-wizard-people.png`, `04-wizard-questions.png`) and the modal, launching before `windowOpens`.

### S3 — Rovo in a modal in the Questions step (v2 §04; replaces P-2) · no screenshot

**Files**: `features/reviewWizard/components/QuestionsStep.tsx`, `RovoQuestionsPanel.tsx`, `RovoBriefForm.tsx`, `RovoRefineForm.tsx`, `RovoStatus.tsx`, `SuggestionResults.tsx`, `SuggestionFooter.tsx`, `SuggestionCard.tsx`, `ReplaceQuestionsModal.tsx`, `hooks/useQuestionSuggestions.ts`.

1. `Draft questions with Rovo` opens an ADS `Modal` with `width="large"`, replacing the side column.
2. Inside the modal:
   - the brief;
   - generation as an **AI-style skeleton** (skeleton rows over `color.background.discovery`, no spinner);
   - the review of suggestions, with the current checkboxes.
3. Footer: `Cancel` and the current primary button (`Add N to questions` / `Replace current questions`). Step 3 does not change until confirmed.
4. **Closing or cancelling discards** the suggestions: reset `useQuestionSuggestions` on close. Decide whether the counter of 5 changes resets or is kept per review and note it in `DECISIONS.md` (P-2).
5. Do not stack two modals: the confirmation of `ReplaceQuestionsModal` goes inside the same modal.
6. Update the P-2 implementation note in `DECISIONS.md`.

**Verify**: generate, refine, add and cancel with `Fairview Demo Team`.

### S4 — Review detail (v2 §06) · screenshot `06-draft-people.png`

**Files**: `features/reviewDetail/components/ReviewHeader.tsx`, `DeleteReviewButton.tsx`, `PeopleTab.tsx`, `PeerChip.tsx`, `FewPeersNotice.tsx`, `features/insights/components/RatingsToolbar.tsx`, `FilterSelect.tsx`, `InsightsFilters.tsx` (only what a review's Insights tab uses), `components/DataTable.tsx`.

1. `Delete` (Draft) with the trash icon as `iconBefore`.
2. People in Draft:
   - **Remove the KPIs**: leave only the line `N users · N peer reviews`.
   - More space between `User`, `Manager` and `Peers · from Teamwork Graph`, and less between tags.
   - The warning icon, vertically centered with the tags.
3. Insights tab (Open and Closed):
   - **Remove the selectors** for order and filter.
   - Sort by header, with a direction arrow.
   - `Search users` search above the table; filters beside it only if needed, with `Clear filters` if any is active.
   - Choose between: (a) installing `@atlaskit/dynamic-table` and migrating the table, or (b) adding sortable headers to `DataTable` with the look of `DynamicTable`. v2 asks for `DynamicTable`, so prefer (a) unless it breaks the P-6 design. Note the decision in `DECISIONS.md`: S6 follows it.
   - The **general** Insights filters are not included (v2 only talks about the review's tab).

**Verify**: People of a Draft against `06-draft-people.png` and Insights of a Closed one.

### S5 — Empty peers tooltip (v2 §06, "To check") · backend

**Context**: commits `5d9d46a` and `a91cae5` (collaboration signals failure with Fairview Demo Team).

1. Reproduce on `david-dev` with the tunnel running: does the resolver return the tooltip empty, or does it fail and hide it?
2. Check the tunnel logs (the safe code from `a91cae5`).
3. Depending on what you see:
   - If the demo data has no shared work: note it in `PENDING.md` §5 and do not touch code.
   - If the signals are not read: it is a defect. Fix it with a test in `src/**/__tests__`, with `Result<T>` and no per-item queries.
4. **Do not expose `accountId`** (D-03). If you touch resolvers, run the `security` subagent over the diff.

### S6 — Reviews list (v2 §03) · reference `docs/wireframes/01-reviews-list.png`

**Files**: `features/reviews/components/ReviewsTable.tsx`, `features/reviews/hooks/useReviews.ts`, `pages/ReviewsPage.tsx`, the table decided in S4, and `hooks/useRememberedToggle.ts` as a pattern.

1. Sort on `Name`, `Status`, `Period under review`, `People` and `Completed` (not on the actions column).
2. By default, `Period under review` with the most recent first and then by status. Remember the user's last order in local storage.
3. Filters above the table, on the left:
   - `Search reviews` search (by name);
   - `Status` with multiple selection (`Draft`, `Open`, `Closed`);
   - `Clear filters` link if any is active.
4. No results: a small empty state with the title `No reviews match your filters`, the text `Try another name or status.` and the secondary button `Clear filters`.
5. Sort and filter on the client over what the resolver already returns (they are not business calculations). No backend changes.

### S7 — Rovo with AI style in Insights (replaces P-1)

**Files**: `features/insights/components/RecurringThemes.tsx`, `features/crossPeriod/components/ThemesOverTime.tsx`, `features/insights/summary/SummaryByRovo.tsx`, `components/RovoLabel.tsx`.

1. Rovo blocks with `color.background.discovery` + `color.border.discovery` and inner cards on `elevation.surface`. A single level: no box inside a box.
2. Keep the footer `Generated by Rovo · may contain mistakes`.
3. Same look as the evidence column in S1.

### S8 — Empty states (v2 §01)

**Files**: create `components/AppEmptyState.tsx`, which wraps `@atlaskit/empty-state` with an optional illustration and a small variant for searches. Use it in `pages/PendingReviewsPage.tsx`, `pages/MyResultsPage.tsx`, `pages/CrossPeriodInsightsPage.tsx`, `pages/ReviewsPage.tsx` and `features/reviewWizard/components/PeopleStep.tsx`. If it fits, migrate `DraftInsights.tsx` and the empty state from S6.

| View | Title | Text | Button |
|---|---|---|---|
| Pending reviews | `You're all caught up` | `When a review opens, the self-review and peer reviews you need to complete will appear here.` | — |
| My results | `Your results will show up here` | `When a review you took part in closes, you'll see your self-review next to your peers' ratings, with the evidence behind them.` | — |
| Insights (fewer than 2 closed) | `Trends need more than one review` | `Insights across reviews appear after your second closed review. Until then, you can see each review's results in its Insights tab.` | Secondary `View performance reviews` |
| Performance reviews (none) | `Run your first fair review` | `Choose the teams and dates. Fairview suggests peers and evidence from the Teamwork Graph, and you can check everything before launching.` | Primary `New performance review` |
| Wizard › People (search with no results) | `No teams matched` | `Check the spelling or try another team name.` | — (small illustration) |

- The illustrations will be made by Elena. Until then, use `assets/fairview-empty-review.svg` with a `TODO` pointing to `PENDING.md` §4 (row 01).
- Settings has no empty state.

### S9 — Closing

1. `reviewer` subagent over the diff from the commit before S1 (and `security` if S5 touched the backend).
2. Walk through the whole flow on `david-dev` (memory "Final flow review"): create, launch, answer, close and see Insights.
3. Update `docs/PENDING.md` §4 and `DECISIONS.md` if anything changed.
4. Prepare a comment for Elena on Improvements v2 about the white background. **Do not publish it without confirmation.**

## Validation (all tasks)

```bash
npm run validate
forge lint
```

## Risks

| Risk | Probability | Mitigation |
|---|---|---|
| `@atlaskit/dynamic-table` and `@atlaskit/logo` bloat the bundle (already 1.6 MB) | Medium | Import only what is needed and measure the build before and after |
| Moving to `DynamicTable` breaks the P-6 design | Medium | Decide it in S4; option (b) is valid |
| Moving Rovo to a modal loses the counter of 5 changes (D-21) | Medium | Explicit decision in S3 |
| Elena's illustrations do not arrive before Dec 22 | Medium | Use the v1 illustration |
| The CommonJS icon leaves the app blank | Medium | `atlaskitIcon` and review in the browser |
| Tunnel or auth failure when reviewing in the browser | High | Check the tunnel at the start (memory "david-dev tunnel") |

## Acceptance

- [x] S1–S9 marked
- [ ] `npm run validate` and `forge lint` pass on each commit
- [ ] Each screen reviewed in the browser against `docs/wireframes/v3/`
- [ ] `PENDING.md` §4 ("Unfinished improvement proposals") closed or with what remains explained
