# Fairview vertical slices

> **Rule:** work only on the active slice. Do not touch the following ones. When you finish, list which acceptance criteria you meet, which you do not, and which open decision blocks you.

Order agreed with the product. The criteria are a copy or direct paraphrase of the [functional Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n). The open decisions are in [`DECISIONS.md`](DECISIONS.md).

| ID | Slice | Status | Blocked by |
| --- | --- | --- | --- |
| FV-0 | Installable app and role-based skeleton | Implemented and deployed; visual verification pending | D-07 (data for non-HR roles) |
| FV-1 | HR creates a review in Draft | Implemented, deployed and verified in the browser; manager chosen by hand (D-04) | — |
| FV-2 | 360 assignment and launch | Implemented, deployed and tested in `david-dev` | — |
| FV-3 | Participant self-review | Implemented and deployed; attaching evidence in Self on the site is still missing | — |
| FV-4 | Peer review with Rovo evidence and anonymity | Implemented, deployed and tested in `david-dev` | Texts and prompts (D-08) |
| FV-5 | Closing and Insights per review | Implemented, deployed and tested in `david-dev`; automatic closing not yet seen | — |
| FV-6 | Rovo: suggestions, summaries, themes, heatmap and agent | Implemented and deployed; the agent actions with data on the site are still missing | D-08 (prompts) |
| FV-7 | Demo packaging | In progress: sample data in `Settings` and the `production` install link are done (link in `README.md`); the video is missing | D-07 |
| FV-8 | My results + person answers page (nice to have) | Implemented, deployed and tested in `david-dev` as HR admin (11.22.0); not tested as a participant or manager without the HR role; authorized before closing FV-0…FV-7 (D-19) | — |
| FV-9 | Cross-period Insights (nice to have) | Implemented, deployed and tested in `david-dev` except the themes; authorized before closing FV-0…FV-7 (D-18) | — |
| FV-10 | Questions suggested by Rovo in the wizard (D-21) | Implemented, deployed and tested in `david-dev` (generate, add and refine) | — |

## FV-0 — Installable app and role-based skeleton

**Includes:** valid `manifest.yml`, a Custom UI that starts, the `health` resolver, base SQL migrations, the hexagonal skeleton and a menu with only the items allowed for the role.

**Acceptance criteria**

- [x] `forge lint` passes after `forge register` (no hand-written `app.id`).
- [x] The full page loads without console errors — verified in Jira; only the host's `report-only` CSP warning appears when framing the Forge iframe, which does not block loading and cannot be fixed from the app.
- [x] The `health` resolver returns `Result` and does not throw exceptions (test included).
- [x] The data model tables are created with idempotent DDL through a single `migrationRunner` (8 tables, including `app_config`).
- [x] Menu items the user cannot use are not shown: decided in the backend, covered by tests, and the full HR admin menu verified in Jira. Manager/participant pending seed data (D-07).

**Output:** an app deployable to `development` and installable on the demo site.

## FV-1 — HR creates a review in Draft

**Includes:** review list, vertical wizard (Details, People, Questions) and Draft detail in Insights / People / Details tabs.

**Acceptance criteria**

- [x] A Draft review opens its detail on the People tab (editable).
- [x] Completed = submitted answers / expected answers (self-reviews + peer reviews); dash in Draft.
- [x] Validation: `periodFrom < periodTo`, `windowOpens < windowCloses`, at least 1 team and 1 question.
- [x] You can jump between already visited steps by clicking the step.
- [x] Questions starts from the 5-competency template, 1–5 scale, and allows adding, editing, reordering and removing.
- [x] **Save review** saves as Draft, computes the peer assignment and goes to the detail.
- [x] Editing a Draft recomputes the assignment only if the period or the teams change (D-04).
- [x] HR can remove peers; it cannot add them manually in the MVP.

**Verified in the browser (2026-11-27):** the wizard opens on Details with the dates of the `Test 2` review; the People step shows `Fairview Demo Team (6)`; **Save review** creates the Draft and the detail opens on People with 6 people and anonymous peers (`Peer A/B/C`). There are no error messages on screen. The content of the `Review rules` accordion is still empty because of D-11 and **Launch review** stays disabled until FV-2.

**Pending for the demo:** seed data (D-07). The `Manager` column no longer depends on `reports-to`: since 2026-12-01, HR chooses the manager by hand (D-04). What is missing overall is in [PENDING.md](PENDING.md).

## FV-2 — 360 assignment and launch

**Includes:** backend computation from Teamwork Graph, human-readable reason, adjustment in Draft, invitations on launch.

**Acceptance criteria**

- [x] Candidates: people in the same review, excluding the person themselves and their manager. (The manager remains unresolved on the site, D-04; the exclusion is covered by tests.)
- [x] `score = 3·sharedWorkItems + 1·crossComments + 2·coEditedPages + 2·sharedGoals` in the reviewed period. (On the site only work items have been checked; goals without a period filter, D-10.)
- [x] The 3 candidates with the highest score are assigned, in descending order of the reviewee's total score. (Covered with tests.)
- [x] Limit: a reviewer receives at most 3 peer reviews; if they are at the limit, the next one is taken.
- [x] If there are not 3 candidates with score > 0, it is filled with people from the same team with the lowest load.
- [x] Each assignment stores its human-readable reason (e.g. `"14 shared work items · 22 comments"`).
- [x] **Launch review** asks for confirmation and moves from Draft to Open; without invitations, the tasks appear in **My reviews** (D-01; since the improvement proposals, **Pending reviews**).
- [x] Tests: limit of 3, fallback and human-readable reason.

## FV-3 — Participant self-review

**Includes:** one-question-per-screen form, progress bar, autosave and resume.

**Acceptance criteria**

- [x] Context labels: role (`Self`), deadline and, for peers, `Anonymous to X`.
- [x] 1–5 scale with the labels `Far below`, `Below`, `Meets`, `Above`, `Far above`.
- [x] Optional comment.
- [x] Optional evidence; if added, it is saved with its URL and opens in a new tab. (Covered with tests; attaching from the Self form untested on the site.)
- [x] Progress is saved automatically.
- [x] **Continue** resumes at the first unanswered question.

## FV-4 — Peer review with Rovo evidence and anonymity

**Includes:** evidence suggestions for the period, evidence validation on extreme ratings and real anonymity in the API and UI.

**Acceptance criteria**

- [x] **Suggested by Rovo** panel only with items created, updated or resolved within `periodFrom..periodTo`. (Limit: Jira, Confluence and PRs only expose the last modification; `resolvedAt` unchecked on the site.)
- [x] Allowed types: Jira work item, Confluence page, Bitbucket PR, Goal or a manually pasted link (`+ Add evidence by link`). (Bitbucket and Goals unchecked on the site.) Extension (user, 2026-12-15): Loom videos (`LOOM`), a search box and type filters in the panel; see `DECISIONS.md` ("Evidence from the whole Teamwork Graph"). Visual check in `david-dev` pending.
- [x] Each evidence item has a checkbox, a linked title and opens in a new tab.
- [x] Rating 1 or 5 with 0 evidence: warning message and **Next** blocked. (On the site 5 was tested; 1 is covered by tests.)
- [x] With at least 1 evidence item: green confirmation.
- [x] Labels `Peer A`, `Peer B`, `Peer C` stable per person and random in order. (Covered with tests.)
- [x] No API response contains the `accountId` of the author of a peer review.
- [x] Tests: evidence mandatory at 1 and 5; anonymity with fewer than 3 answers.

**Tested in `david-dev` (2026-11-29):** Confluence and Jira suggestions, warning and blocking, pasted links (Jira, external and `javascript:` rejected), saving 7 new links, reload, `Submit` and the Rovo action `suggest-evidence`. Suggestions are chosen by the item's title only.

## FV-5 — Closing and Insights per review

**Includes:** automatic/manual closing, KPIs, ratings table, themes, heatmap and HR calibration.

**Acceptance criteria**

- [ ] At `windowCloses` the review moves to Closed automatically (D-02); HR can also press **Close review**.
- [x] No way back: Draft → Open → Closed.
- [x] On closing, each person's `PersonSummary` is generated. (Only with 3 of 3 peer answers, D-16.)
- [x] Team and project filters; KPIs: completion, ratings with evidence, self vs peers gap and peer reviews submitted.
- [x] **Ratings by person**: Person, Self, Peers avg, Gap, Evidence and **View answers** (D-05).
- [x] Ratings distribution, recurring themes and a heatmap by project/client with a possible context-problem signal. (Project only, D-13.)
- [x] Reviewer calibration for HR admin only (D-03) and only with the review in Closed (D-14, revised).
- [x] Peer ratings and comments only if 3 of 3 have answered; otherwise a hidden-data message.
- [x] Team or project aggregates only with 3 or more people. (Covered with tests.)

**Tested in `david-dev` (2026-11-30)** with `Demo (simulated)`, made of invented answers: Insights, `View answers` with `Peer A/B/C`, summary, themes, heatmap, calibration in Closed and absent in Open, modals and 420 px width; `Close review` and the project filter, before the W12 fixes. Not seen on the site: automatic closing, `Close review` after W12, team filter, manager permissions and a summary generated with the new prompt.

## FV-6 — Rovo: suggestions, summaries, themes, heatmap and agent

**Includes:** `rovo:agent`, actions added in this slice and the `RovoGateway` adapter.

**Acceptance criteria**

- [x] Suggests evidence from the period for each question; never outside `periodFrom..periodTo`. (Date limits in FV-4.) The sources are now read once per reviewer, reviewee and period (cache of 15 minutes) and Rovo picks from up to 40 items; the search is lexical and does not call the LLM (2026-12-15).
- [x] Summarizes strengths, where to grow and context per person. (Only with 3 of 3 peer answers, D-16.)
- [x] Detects recurring themes and possible context problems by project/client. (Project only; the signal is computed by the backend, D-13.)
- [x] Never returns ratings or rankings and never orders people. (Summaries and themes filtered in the backend with a pattern list; the agent's free-form answer depends only on its prompt: tested in `david-dev` 12.10.0 with questions meant to bypass the rules, without a single failure. It is a sample, not a guarantee.)
- [x] Never reveals the identity of peers; uses `Peer A/B/C`. (The actions do not return authors; covered with tests.)
- [x] The actions go through `RovoGateway` and check permissions in the backend. (Covered with tests.)

## FV-7 — Demo packaging

**Includes:** seed data, install link and video < 5 min.

**Acceptance criteria**

- [ ] Believable seed data in Jira, Confluence, Bitbucket/Goals and teams (D-07).
- [ ] The demo walks through the MVP screens without console errors.
- [ ] Install link + video under 5 minutes ready before 2026-12-22 12:00 PST.

## FV-8 / FV-9 — Nice to have

**FV-8:** `My results` (Closed only, averages without individual answers) and a full page of answers per person (breadcrumb, navigation, KPIs, **Summary by Rovo** panel).

**FV-9:** Cross-period Insights (range selector, variations, ratings by competency, % with evidence, team heatmap and themes over time).

They are not started until FV-0…FV-7 are closed and time allows, unless the user authorizes it (FV-9: D-18; FV-8: D-19).

## Pending (as of 2026-12-01)

**Development**

- **Share** (review detail): done and tested in `david-dev` 12.2.0 as HR admin. The detail has the URL `/reviews/<reviewId>` and `Share` copies the full site link; reload, Back and direct link work. On copying, the button shows `Copied` for 2 s (text requested by the user; the Definition does not give it), tested in `david-dev` 12.3.0. While it says `Copied` it stays disabled (requested by the user), tested in `david-dev` 12.4.0.
- **Review rules** (wizard): done with the approved texts (D-11) and tested in `david-dev` 12.8.0 as HR admin: closed by default (expanded by default since 2026-12-17, user decision in D-11), four headlines with the icon of their topic and an information button that opens the popup. Review the texts if any rule they describe changes.
- **Rovo agent** (D-08): prompt and suggested questions approved and tested in `david-dev` 12.10.0. The Rovo panel's search does not list it; it is under `Browse agents` → `All agents`.
- **Team loading:** retries for the intermittent Teamwork Graph error extended to about 7.6 s, `Try again` next to the error and the `TWG_NOT_PERMITTED` code in the log to confirm the cause (still unconfirmed). In 12.10.0 the teams loaded on the first try; `Try again` has not been seen on the site.
- **All teams in the wizard** (D-06): done in code with the persisted query and paginated teams and members; tested in `david-dev` 12.11.0 as HR admin: the People step shows the site's 23 teams with their number of people (without saving any review). Selector redesigned as cards in a grid, with a search box, a count and `Clear selection` (texts approved by the user, including `No teams match your search`), tested in `david-dev` 12.13.0. Afterwards, at the user's request, without checkboxes (the whole card is the button) and with each team's avatar, as in the Atlassian directory; tested in `david-dev` 12.14.0. Before `production`: check that the same `queryKey` works on another site and environment, and what an HR admin who is not a site administrator sees.
- **Look and feel** (D-20): icons in the native menu and a `Frame` at the height of the main area (no white strip; long pages scroll inside), tested in `david-dev` 12.9.0 as HR admin.
- **App and agent icon** (Improvement proposals, block 10): `static/icons/fairview.svg`, a vector made from the user's logo, as the `icon` of `global:ui` and `rovo:agent` in the manifest. Tested in `david-dev`: it shows at the top left and on the loading screen. Not seen in the app switcher or in the Rovo chat.
- **My reviews for everyone** (Definition, 05): someone who is not HR and is not in a review no longer gets an empty menu; they see `My reviews` (now `Pending reviews`) with `No pending reviews`. Done in the backend with tests; not seen on the site.
- **Settings** (D-06): done in code with tests (default HR admin = Jira administrators through the `ADMINISTER` permission; selectable group in `Settings`). Tested in `david-dev` 12.15.0 as a Jira administrator: `Settings` appears in the menu, the dropdown lists the site's groups (`groups/picker` and `mypermissions` work with the current scopes), saving `administrators` shows `Settings saved` and Reviews remains accessible. Not seen as a user who is not a Jira administrator. In `david-dev`, `administrators` stays saved as the HR group.
- **Manager chosen by hand** (D-04): done with tests (643) and tested in `david-dev` 12.16.0 as HR admin on the `Draft check (simulated)` Draft: choosing, searching users, error when choosing herself, warning and recomputation if the manager was a peer, removing and persistence on reload. With 6 people, the recomputation can leave someone with fewer than 3 peers (limit of 3 reviews per reviewer): `Peer reviews 0 / 17`. Not seen on the site: the manager's view (`Reviews with your team`, `/insights/reviews/<id>`), which needs another account and launching a review; `TeamDirectoryGateway.listManagers` is left unused.
- **Improvement proposals 01–08** (Confluence, 2026-12-02): done in commits `0167dfc` (02, 03, 06) and `8ebb67b` (01, 04, 05, 07, 08). Navigation ends up as `Pending reviews (N)` and `My results` for everyone and, after a separator, the Admin group (`Insights`, `Performance reviews`, `Settings` depending on the role). Tested in `david-dev` 12.31.0 as HR admin. Not seen on the site: yellow and green warnings when choosing 1 or 5, warning when launching before the window, the `My results` page and People of a Draft.
- **Improvement proposals 06 (second pass), 09 and 10** (Confluence, revised 2026-12-05): 09 done in `7cfa356`. 06 and 10 done in `897f8f7`: brand colors in charts from a single module (`chartTokens.ts`), paired Self/Peers bars, distribution, evidence bar and avatar in `Ratings by user`, themes with the Rovo icon, relative heatmaps with the teal palette; in general Insights, KPIs with mini bars (`history`), a line chart per competency with a dashed Self (`selfValues`, with 3 or more submitted self-reviews), evidence bars and a team heatmap. In `90b1e40`, a custom tooltip on each bar, point and cell, and a sentence under `Ratings by competency over time` and `Ratings with evidence by review` (texts proposed by the implementer). Tested in `david-dev` as HR admin at 1440 and 800 px, with the mouse over each chart.
  - **Missing from block 10:** "the logo works as the legend of all the charts" has been applied as the same colors in the logo and the legends, not with the logo drawn in the legend; and the name *fairview* in Outfit SemiBold and lowercase is not used: the title is painted by Jira from the manifest (`Fairview`) and the app loads no brand fonts. To be confirmed with the user.
  - **Missing from the v2 images (not in the page text; the backend does not send it):** a reading sentence in the general Insights KPIs, `Biggest gap in…`, the delta in each competency's header (`3.0 ↑ 0.1`), the `Hidden · 2 of 3` pill, a counter next to `Ratings by user`, and sort arrows in the headers. The real photo in `Ratings by user` is done (2026-12-16): `getInsights` reads it through the `ParticipantAvatarReader` port; if Jira fails, the default avatar shows. The mentions of each theme per period will not be done (D-03, D-18).
  - **Limitations:** tooltips only open with the mouse; with keyboard and screen reader the values remain in the text and in the accessible table.

**Verification**

- Postponed by the user. Summary in two calls with the real LLM: a review must be closed with someone at 3 of 3. In `Q4 check-in (simulated)` one answer about Elena is missing; it is not closed for now.
- Rovo agent as a manager or participant without the HR role (tested only as HR admin).
- Automatic closing at `windowCloses` (FV-5).
- Participant or manager without the HR role; menu reconnection when the host's history is slow.
- Before `production`: page restrictions in Teamwork Graph, a site with no prior Confluence installation (D-10) and the install link with `global:ui` (D-20).

**When development ends**

- Joint review of flow, permissions, HR admins and the origin of teams and users.
- Reinstall from scratch, seed data and rehearsal (FV-7).

## Improvements v3 and meeting (2026-12-14)

Plan: [`improvements-v3.plan.md`](../.claude/plans/improvements-v3.plan.md). Decisions in [`DECISIONS.md`](DECISIONS.md).

- [x] 01, 03, 06, 07 and the meeting changes (Rovo, labels with year, charts, sample data): done; seen in `david-dev` (13.4.0, 2026-12-15) as HR admin.
- [x] 00, 02, 04 and 05: done after Leo's answers; seen in `david-dev` as HR admin. Not seen on the site: a manager's view.
- [x] Sample data `Add` fits in 25 s: 8–9 s in `david-dev` (2026-12-14).

## FV-10 — Questions suggested by Rovo (D-21)

**Includes:** compact question list in the Questions step, a "Draft questions with Rovo" panel with selectable suggestions and chat-style refinement; `suggestQuestions` resolver with Forge LLM.

**Acceptance criteria**

- [x] Only HR admin can call `suggestQuestions`; everyone else gets `FORBIDDEN` (test).
- [x] With valid text, up to N suggestions arrive (5, 8 or 10; fewer if the backend discards some) with title, help and competency within the limits; if none remain, an error.
- [x] A competency that already exists with a different spelling is not marked as new.
- [x] An invalid, empty or late output returns an error; the UI shows "Rovo couldn't draft questions" and the list does not change.
- [x] Add appends at the end; Replace asks for confirmation; everything stays editable and Save review validates as it does today.
- [x] Up to 5 changes per wizard; the chosen ones are kept and not repeated.
- [x] No call when the step loads; no log with HR's text or the model's output.
- [x] Verified in `david-dev` with Playwright, without console errors.

**Verified in the browser (2026-12-10):** as HR admin in `david-dev`, Generate returns 8 suggestions, Add 1 appends them to the end of the list and a change ("Add one about handling incidents and on-call") returns new questions without repeating the chosen ones. No app errors in the console (only host warnings). No review saved. During the test the following were fixed: the prompt contradicted HR's changes ("data, not instructions") and the model did not answer in JSON; the filter discarded help texts longer than 240 characters (raised to 400).

## FV-11 — Rovo questions across projects and teams (D-22)

**Includes:** actions `get-project-signals` and `get-team-overview`, prompt and conversation starters. Design: [`rovo-projects-teams.design.md`](../.claude/plans/rovo-projects-teams.design.md); plan: [`rovo-projects-teams.plan.md`](../.claude/plans/rovo-projects-teams.plan.md).

**Acceptance criteria**

- [x] Scope as general Insights: HR admin everything, manager their reports, participant `FORBIDDEN` (tests).
- [x] Groups under 3 people never appear; no numbers, ids or names reach the agent (tests).
- [x] Team choices when there is more than one or the team is unknown (tests).
- [x] Themes failing or slow do not break the team answer (test).
- [ ] Tried in `david-dev` with sample data as HR admin: both questions answered in the chat.

