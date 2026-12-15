# UI review and visual system proposal — 2026-12-10

A review of every Fairview screen on `david-dev` (Jira `one-atlas-aklz`), compared with the v1 ([`wireframes/`](wireframes/README.md)) and v2 ([`wireframes/v2/`](wireframes/v2/README.md)) wireframes and checked against the [Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n), `DECISIONS.md` and `PENDING.md`.

- **How:** Playwright at 1440 px and 800 px, read-only. Nothing was saved, launched or answered. In the wizard we went as far as Questions and generated Rovo suggestions once; we left with `Cancel`.
- **Version:** first pass on what was deployed (no tunnel); the verification of the fixes was done with `forge tunnel` and the code of commit `4158986`.
- **Captures:** [`images/revision-ui-2026-12-10/`](images/revision-ui-2026-12-10/).
- **What the Definition says about design:** each reference image is *"for inspiration only. The final design doesn't need to match it exactly: follow the rules and acceptance criteria on this page and the Atlassian Design System"*. Design counts for 20% in the contest (*Judging criteria*). There is room to improve the look without leaving the Definition.

---

## 1. Fixed in commit `4158986`

| # | Problem | Fix | Checked |
| --- | --- | --- | --- |
| 1 | When opening the app or changing section, 10 to 30 s of blank screen with a 16 px spinner at the top left that looked like a stray pixel ([capture](images/revision-ui-2026-12-10/13-carga-en-blanco.png)). | `components/PageLoading.tsx`: a centered `large` spinner in a 240 px area. Used in all 12 full-page waits. | Yes, on the tunnel |
| 2 | A vertical scrollbar inside tables that fit entirely (`Teams over time`, `Projects and clients`); the legend was cut off ([before](images/revision-ui-2026-12-10/02-teams-antes.png) · [after](images/revision-ui-2026-12-10/03-teams-despues.png)). | `ScrollArea`: `overflowX: auto` made `overflowY: auto` by CSS rule; it is now `overflowY: hidden`. | Yes |
| 3 | The answer form and the `My results` detail did not change the URL: the browser's Back left the section and they could not be linked. | Routes `/pending-reviews/<assignmentId>` and `/my-results/<reviewId>`. When returning to My results, the row you came from is focused. The backend now opens a form only for its reviewer (`loadOpenAssignment.ts`), so the link is of no use to anyone else (D-03). The draft is saved on unmount, so Back does not lose answers. | Yes, forward and Back on both |
| 4 | Collapsible cards: a button without an accessible name on some, and an 8 px `▾` character as the icon. | The button goes inside the `h2` (*disclosure* pattern), with ADS chevrons and a 32 px area. | Yes: the four Insights buttons have a name |

Pending: the security of point 3 has not been through the `security` subagent. The reasoning is above; it should be confirmed before deploying.

---

## 2. Screen by screen

Legend: 🔴 failure · 🟡 difference from wireframe or Definition · ⚪ detail · ✅ fine.

### 2.1 Insights (general) — [capture](images/revision-ui-2026-12-10/01-insights-general.png) · v2 wireframe `06-insights-across-reviews.png`

- 🟡 The KPI numbers use `Text size="large"` (16 px); in v2 they are about 32 px and carry the most weight on the screen. `KpiTrendCard.tsx:44`, `KpiCard.tsx:18`.
- 🟡 The filters are below the title; in v2, to the right of the title.
- 🟡 The 5 competencies split 4+1 at 1440 px: the grid uses `minmax(200px, 1fr)` (`CompetencyTrend.tsx:20`). In v2 they sit in a single row.
- 🟡 `Ratings with evidence`: Q2 and Q3 at 0% have no bar or label, and the card ends up shorter than the Themes one, leaving a gap underneath.
- ✅ Sentences under the KPIs: not a defect. They were tried and removed on purpose (DECISIONS, 2026-12-10, "Rovo summary sentences in Insights").

### 2.2 Performance reviews (list) — [capture](images/revision-ui-2026-12-10/04-reviews-list.png) · wireframe `01-reviews-list.png`

- 🟡 The progress bar fills the whole column, with the % below and in olive green; in v1 it is a short bar, in blue, with the % beside it.
- 🟡 The `Sample` label goes under the name and makes the rows taller; long dates split onto two lines.
- ⚪ Review names and breadcrumbs are `button`s, not links: they cannot be opened in another tab. The current page's breadcrumb can be clicked.
- ⚪ The header of the actions column (`…`) has no accessible name.
- ✅ Order Draft → Open → Closed, as the Definition asks.

### 2.3 Draft detail · People — [capture](images/revision-ui-2026-12-10/05-draft-people.png) · wireframe `03-review-detail-draft.png`

- 🟡 **The 4 KPIs at zero are missing.** The Definition says: *"People: 4 KPIs at zero (Reviews completed, Self-reviews 0/N, Peer reviews 0/M, Ratings with evidence)"*. `SPECIFICATION.md` FV1-08 asks for it too. I find no decision that removes them.
- 🟡 **A warning on each row** (`Only 2 peers. Peer results will stay hidden.`). The Definition says *"No alerts"* in People of a Draft. With small teams the warning is useful, but it contradicts the source → user decision (§6).
- ⚪ The peers' tags are square and the × to remove them is about 10 px; in v1 they are rounded *chips*.
- ✅ No `Share` and with `Delete` in Draft: decision of Propuestas de mejora 03 (`PENDING.md` §3).

### 2.4 Closed detail · Insights — [capture](images/revision-ui-2026-12-10/06-closed-insights.png), [charts](images/revision-ui-2026-12-10/07-closed-charts.png) · v2 wireframe `06-review-insights-closed.png`

- 🟡 `Ratings by user` comes before the charts; in v2, after.
- 🟡 Sorting is done with a `Select` and an `Ascending` button; in v2 they are sortable column headers (`Gap ↓`).
- 🟡 The distribution leaves stray `0` labels over zero-height bars.
- 🟡 Rovo themes: a purple card inside another card, with a double border.
- ⚪ In `Projects and clients`, the Signal column says `None`; v2 uses `—`.

### 2.5 Pending reviews and form — [capture](images/revision-ui-2026-12-10/08-answer-form.png) · wireframes `06-my-reviews.png`, `07-peer-answer-form.png`

- ✅ They match the wireframes and hold up well at 800 px.
- ⚪ The context labels (`Anonymous to Kevin`, `Due Jan 9`) use square tags with small text; v1 uses pills.

### 2.6 My results — [capture](images/revision-ui-2026-12-10/09-my-result.png)

- ✅ Meets the Definition (KPIs, Self vs Peers bars per question).
- ⚪ The bars do not show the 0–5 scale, and the table's `View` button floats in the middle of the column.

### 2.7 Settings

- ✅ Fine. ⚪ The clear button on the group selector allows leaving the app without HR admins until it is saved; I have not tested it.

### 2.8 Wizard — [Details](images/revision-ui-2026-12-10/10-wizard-details.png) · [Questions](images/revision-ui-2026-12-10/11-wizard-questions.png) · [Rovo](images/revision-ui-2026-12-10/12-wizard-rovo.png) · wireframe `02-new-review-wizard.png`

- 🟡 It uses the browser's native date fields: they show `01/01/2027` depending on the system language. The ADS convention is `DatePicker`, with `Jan 1, 2027` as in the wireframe.
- 🟡 The line joining the *stepper* steps is missing.
- 🟡 In Review window, the wireframe's `Invitations are emailed when you launch` is missing. Correct according to D-01 (no emails are sent): it is the wireframe that is out of date.
- ⚪ People: the team grid scrolls inside its box and cuts cards halfway; the team icons use random colors.

---

## 3. The Questions step and the Rovo chat (D-21)

**Yes, I got as far as Questions** with the `Fairview Demo Team` team and generated 8 suggestions.

### What works

- The logic: the brief, choosing how many suggestions, ticking the ones you want, adding or replacing with confirmation, and the limit of 5 changes.
- Rovo never scores, and the panel makes that clear.

### What I am not convinced by in the chat design

1. **It is a half-chat.** There are only user bubbles (the brief and the changes). Rovo does not "answer" in the thread: its answer is a grid of cards that replaces the previous one. Two metaphors are mixed, conversation and results form, and neither is complete.
2. **It covers what matters.** With 8 suggestions, the pink block is over 1,000 px tall and pushes the real list of questions, which is what gets saved, off the screen. There are two lists of questions with two different styles: grid cards and rows.
3. **It is the part of the app that most "smells of AI".** A `discovery` pink-violet background on the whole block, a violet border, a `by Rovo` lozenge, chat bubbles and a spinner with "Rovo is drafting questions…". On top of that, the wait was about 45 s with only a spinner: the UX guidance advises against spinners longer than 10 s without progress.
4. **Noisy row actions.** `Move up · Move down · Edit · Remove` as four text buttons on every row compete with the question text.

### Proposal (same functionality, without changing D-21)

- **The question list leads.** It goes first and takes up the panel. Rows are compact: drag handle, number, text, competency in gray, and on the right an `Edit` button and a `…` menu (Move up, Move down, Remove).
- **Rovo as a side aid, not a block on top.** A secondary `Suggest questions` button (Rovo icon + text) opens a column on the right. It is the same pattern as the evidence panel of the answer form, so the app repeats a single pattern for "Rovo suggests, you choose".
- **No chat thread.** The brief stays at the top as editable text, and the changes as quick *chips* (`More about collaboration`, `Shorter`, `Fewer about delivery`) plus a free field `Ask for changes`. The `2 of 5 changes used` counter goes below, in gray.
- **Suggestions with the same row component** as the list, with an `Add` per row and `Add all selected` at the bottom. When added, the row appears in the list with a 1 s highlight.
- **A wait with structure.** 3-row skeletons instead of the spinner and, if possible, show the questions as they arrive.
- **Violet only on the Rovo icon and the `Suggested by Rovo` label.** White background and neutral border. This **clashes with the decision of 2026-12-05** ("Rovo containers use the ADS AI tokens") → user decision (§6).

---

## 4. Visual system proposal: modern, sober and the same across the whole app

### 4.1 Direction

An internal-tool **"Swiss / minimal"** style, the one the `ui-ux-pro-max` skill base recommends for "B2B SaaS HR internal tool": neutral surfaces, 1 px borders, a clear typographic hierarchy, medium density and color only where it means something. From that recommendation we use the pattern (*app shell* + KPI strip + table + detail panel) and discard its palette and font: in Forge, the ADS tokens and the brand palette in `DECISIONS.md` rule.

**What makes an app look "made with AI"**, and what I propose instead:

| Signal | Where it is today | Proposal |
| --- | --- | --- |
| Blocks with a gradient or violet background | Questions panel, Rovo themes (double box) | White background; violet only on the icon and the label |
| Sparkles (✦) on every title | Themes over time, Recurring themes | Only on the `Suggested by Rovo` label |
| Chat bubbles | Wizard Questions | Brief + change chips |
| `by Rovo` lozenge on every block | Several cards | A single footer: `Generated by Rovo · may contain mistakes` (already exists) |
| Long spinners without structure | Page load, Rovo | Skeletons shaped like the content |
| Many boxes inside boxes | Themes, competency charts | One card level; separators inside |

### 4.2 Inconsistencies measured in the code

| What | Today | It should be |
| --- | --- | --- |
| Section titles (`h2`) | 4 sizes: `large`, `medium` ×6, `small`, `xsmall` ×4 | One: `h2 small` inside `SectionCard` |
| Small text | 71 uses of `Text size="small"`: almost the whole app reads at 12 px | Body at 14 px (`medium`); `small` only for metadata |
| KPI cards | 2 components (`KpiCard`, `KpiTrendCard`) and 4 wrappers with different sizes | One `KpiTile` |
| Tags | Square labels for task status, `Sample`, peer chips and form context | `Lozenge` only for status; rounded `Tag` for people; gray text for metadata |
| Page header | List: title and action on the right · Insights: filters below · Detail: breadcrumbs, lozenge and actions | One shared `PageHeader` |
| Navigation | Names and breadcrumbs as `button` | Real links (`href` + `push`) |

### 4.3 System rules (everything with ADS tokens)

- **Typography.** `h1` page `large` · `h2` section `small` · `h3` subsection `xsmall`. Body `Text` medium (14 px). Metadata `small` + `color.text.subtle`. KPI figures use `font.heading.large` and `font-variant-numeric: tabular-nums`, like all numbers in tables and charts.
- **Spacing.** Page `space.400` (32 px) · between sections `space.300` (24) · inside a card `space.200` (16) · between rows `space.150` (12). A single 12-column grid for the content width.
- **Surfaces.** White page (decision of 2026-12-08) · cards with a 1 px `color.border`, `radius.large` and no shadow · a single card level.
- **Color.** Neutrals for everything; Jira blue only for actions and links; brand palette only in charts (Self amber, Peers teal, Rovo violet on the icon); lozenges with their ADS appearances (`default`, `inprogress`, `success`).
- **Tables.** All with `DataTable`: 48 px rows, header in `small` subtle, numbers right-aligned, name as a link, status as a lozenge in a fixed column, actions in `…` on the right and sorting by header wherever there is sorting.
- **States.** Loading: a skeleton shaped like the content (KPIs, table rows); `PageLoading` only when the shape is unknown. Empty: a shared `EmptyState` (brand illustration, title and action). Error: `SectionMessage` inside the section that fails, not the whole page.
- **Motion.** 150 ms hover and focus; a brief highlight when adding or moving a row; no decorative animations; respect `prefers-reduced-motion`.

### 4.4 Shared components I propose to create or unify

`PageHeader` (breadcrumbs, title, metadata line, actions and filters on the right) · `SectionCard` (already exists as `CollapsibleCard`; a single title size) · `KpiTile` (label, large value, change, optional mini bars) · `KpiStrip` (4 columns that become 2 on narrow screens) · `DataTable` with sorting by header · `PersonCell` (avatar, name, team) · `StatusLozenge` (already exists) · `EmptyState` · `Skeleton` for KPIs and rows · `RovoLabel` (icon + `Suggested by Rovo`) · `SuggestionPanel` (a right-hand column shared by evidence and questions).

### 4.5 How each screen would end up

- **General and per-review Insights:** `PageHeader` with filters on the right · `KpiStrip` with 28–32 px figures · charts in a single-level `SectionCard` · competencies in a row of 5 (`repeat(5, 1fr)` grid from 1200 px) · Rovo themes as a list with separators, without a violet box.
- **Reviews list:** compact table · short progress bar (80 px) with the % beside it · `Sample` as an inline lozenge · name as a link.
- **Draft detail:** `KpiStrip` at zero (Definition) · peers as rounded `Tag`s with a 24 px ×.
- **Wizard:** ADS `DatePicker` · *stepper* with a joining line · Questions as in §3.
- **Form and My results:** already close; only labels and KPIs are unified.

### 4.6 Perceived performance

- The bundle weighs **1.6 MB (461 KB compressed)**: splitting it by section with `React.lazy` reduces the first load.
- Going back to a list requests everything again (about 5 s): an in-memory cache of the last response (*stale-while-revalidate*) would make the return immediate.
- Reviews list: more than 20 s even with the tunnel. The resolver should be measured; it may be running extra queries.

---

## 5. Proposed plan in phases

1. **Shared base, no big visible change:** `PageHeader`, `KpiTile`/`KpiStrip`, title and text scale, real links. It touches almost every screen, but each change is small.
2. **Insights:** large figures, filters on the right, 5 competencies in a row, bars at 0%, themes without a double box, sorting by header.
3. **Wizard:** `DatePicker`, *stepper* and redesign of Questions (§3).
4. **Draft People:** KPIs at zero and chips, according to what is decided in §6.
5. **Performance:** skeletons, `React.lazy` and list caching.

Each phase is validated with `npm run validate`, `forge lint` and a browser review at 1440 and 800 px.

---

## 6. Decisions (all accepted by the user on 2026-12-10)

Mockup: [Fairview — visual proposal](https://claude.ai/artifact/VQ18LmFM9makXff2ARRZk4). Recorded in `DECISIONS.md`, "Shared visual system".

| # | Question | What the source says | Proposal |
| --- | --- | --- | --- |
| P-1 | Do we remove the violet Rovo containers and leave violet only on the icon and the label? | DECISIONS 2026-12-05: "Rovo containers use the ADS AI tokens". The Definition says nothing about color. | Yes: it is the biggest "app made with AI" signal |
| P-2 | Redesign the Questions step as in §3 (list first, Rovo in a side column, no chat)? | D-21 describes the behavior, not the form. | Yes; same behavior |
| P-3 | Add the 4 KPIs at zero to People of a Draft? | Definition, *Draft*: "4 KPIs at zero…". SPECIFICATION FV1-08. | Yes, with `KpiStrip` |
| P-4 | Keep the `Only N peers…` warning in Draft? | Definition, *Draft*: "No alerts". | Keep it, more discreet (icon + tooltip), and record the deviation in `PENDING.md` §3 |
| P-5 | ADS `DatePicker` in the wizard? | Definition: "follow … the Atlassian Design System". | Yes |
| P-6 | Apply the visual system of §4 to the whole app, in phases? | Definition: the images are inspiration; ADS rules. | Yes, starting with phase 1 |
