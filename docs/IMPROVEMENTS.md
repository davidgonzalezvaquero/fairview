# Proposed improvements — review of 2026-12-02

Complements [PENDING.md](PENDING.md). Nothing here is decided: these are **proposals** to check with product (Elena and Leo) before touching code, as `CLAUDE.md` requires. Each one says what the source says today, what is missing and what is proposed.

Priority: **A** before the demo · **B** if there is time · **C** after the contest.

---

## 1. Improvements to the Definition (Confluence 3964929)

### 1.1 Gaps and contradictions worth closing in writing

| # | Section | What it says today | Problem | Proposal | Prio |
| --- | --- | --- | --- | --- | --- |
| D1 | 04 Assignment and Anonymity | Candidates: the people in the review minus oneself and their manager. Peer results only with 3 of 3. | **With fewer than 5 people (or 4 without a manager) nobody can have 3 peers**, so nobody ever sees peer results. The same goes for anyone who loses a peer in Draft by removing one (rule 7). Today this happens in `Draft check (simulated)`: one person has 2 peers and there is no warning. | Add a rule: "A person with fewer than 3 assigned peers will have no peer results". In Draft, show a warning per row. This contradicts "No alerts" in section 06; that sentence has to change. | A |
| D2 | 04 Dates, 06 Draft | "Invitations are sent on launch". Wireframe 02 says "Invitations are emailed when you launch" and 03 "Launch emails each person…". | D-01 decided not to send emails. With no reminders (out of scope), **nobody finds out they have tasks** unless they open the app. | Write the cut into the Definition. Consider a minimum: a Jira notification or a Rovo agent message ("You have 3 pending reviews"). | A |
| D3 | 04 Anonymity · open comment on image 03 | Wireframe 03 shows the reviewers' names in Draft. | Unresolved comment (Elena, Dec 2: "I'll look into it"). D-12 shows them in Draft and not afterwards. | Close the comment with D-12 as implemented, or change it. If it changes, `Review rules` (D-11) must be reviewed. | A |
| D4 | 04 Anonymity | "…except to the person themselves in My reviews". | It is ambiguous: who is "the person themselves", the author or the reviewee? The implementation understands that the reviewer sees whom they review and never the other way round. | Rewrite: "Whoever reviews sees whom they review; the reviewee never sees who reviewed them". | B |
| D5 | 03 Roles | HR admin = "Jira group configured in the app (default: site administrators)". | It does not describe the `Settings` screen or who sees it (D-06: Jira administrators with `ADMINISTER`). On new sites the "site administrators" group does not exist under that name. | Add `Settings` to 03 and to 05 (Navigation), with its text. | A |
| D6 | 03 Roles, 07 Model | Manager = "each person's manager field in the review". | It does not say where it comes from. D-04 solved it with manual selection in Draft. | Add "HR picks it in People (Draft); it can be removed; it is never a peer of that person". | A |
| D7 | 06 A person's answers | "Comments with clickable evidence". | It contradicts D-03 as implemented: peers' evidence is shown only as a count ("2 of 3 peer answers include evidence"), because a specific link can identify the author. | Record the deviation or decide to show it without linking it to the `Peer` label. | A |
| D8 | 04 Evidence | Rovo searches for what was "created, updated or resolved" in the period. | Teamwork Graph does not expose Jira's update date (D-08). Pasted Confluence links are accepted without checking the period. | Record both limitations. | B |
| D9 | 06 Insights | "Heatmap by project or client". | The "client" concept does not exist (D-13). The screen is titled `Projects and clients`. | Remove "client" from the Definition and the UI ("Projects"), or define where the client comes from (e.g. project category). | B |
| D10 | 06 Insights, context signal | "Signal of a possible context problem". | The rule (D-13: more than half with an average < 3) **flags every project** in `Q4 2026 results (simulated)`, and the summary says "Possible context issues were flagged for the Legal Team, Marketing Content and Sales". If everything is a signal, it informs nothing. | Define the signal in relative terms: the same people score clearly better on other projects, as the text of wireframe 04 suggests ("Same people score 3.6 on other work"). | B |
| D11 | 06 Wizard, Questions | "Template of 5 competencies". | It does not give the texts. D-09 uses the names (`Execution`…) as the title and no `helpText`. Wireframe 07 has a descriptive title ("Delivers quality work on time") and a help text. The form ends up poor. | Have product write the 5 questions with title and help text; the model already has `helpText`. | A |
| D12 | 06 Reviews | There is no way to delete or archive. | A test Draft stays forever. Today there are 17 reviews and repeated names. | Add "Delete draft" (Draft only, with confirmation) and a unique name or a duplicate warning. | B |
| D13 | 04 Dates | `windowOpens` defines when answering is possible. | Answering is accepted with the review Open even if `windowOpens` has not been reached (FV-3 decision). The Definition does not say so. | Write the rule: "Answers can be given from launch until closing" or validate the window. | B |
| D14 | 04 Assignment | Scoring over the period's Teamwork Graph. | Technical limit of 30 people per calculation (D-10), with an arbitrary cut. In large teams, someone may end up without signals. | Write the limit and the behavior (a warning on save), or choose the cut by the reviewee's team. | A |
| D15 | 06 My results | `Evidence` column. | It does not define what counts (D-19 solved it). Today rows appear with everything `—` (`Test 2`, `Q4 check-in`) without explanation. | Define the formula and the text for when there is no data. | B |
| D16 | 08 Architecture | "Full-page Forge app". | D-20 changed to `global:ui` with a native menu and `Frame`. | Update. | B |
| D17 | 09 Guide, DoD | "No console errors…". | It does not ask for accessibility, and the judges score Design at 20%. | Add "WCAG 2.2 AA in the form, wizard and tables". | B |
| D18 | 09 Guide | The text ends in "…can be shown in the demo.**Eval**". | There is a stray leftover piece of text. | Delete "Eval". | C |
| D19 | 05 Navigation | The app opens on `Insights` for HR. | With the default range (`Last 3 reviews`), the home page shows `Average peer rating —`, `Completion 0%` and `−29% vs. previous review`, because the latest closed review (`Test 2`) has no answers. It is the first thing the judges would see. | Define that only closed reviews with data count, or that HR lands on `Reviews`. | A |

### 1.2 Open comments on the page

- **"01 Context"** (Elena → Leo: simplify or drop anything?). Leo answered "I'll review" on Nov 30. Proposal for the reply: with delivery on Dec 22, freeze the scope; the NICE TO HAVE items are already done. Product would still have D1, D2, D11 and D19 pending.
- **Anonymity on image 03:** see D3.

### 1.3 Decided deviations the Definition does not yet reflect

Pending since Nov 30 (`DECISIONS.md`, "Known deviations"): D-01 (no invitations), D-04 (manager by hand), D-06 (`Settings`, default HR = `ADMINISTER`), D-12 (peers without names in Open/Closed), D-13 (no client), D-14 (calibration with participation only), D-19 (`Context` removed from My results) and D-20 (`global:ui`). Recommendation: an "Implementation decisions" section at the end of the Definition, with one line for each.

---

## 2. Visual improvements (wireframe versus what is seen on `david-dev`)

Captures in `.playwright-mcp/audit-*.png`. The wireframe is "inspiration", so only differences that **lose information** or **look worse on video** are listed.

### 2.1 Reviews list (wireframe 01)

- `Completed`: the % goes **below** the bar and the bar is dark gray. In the wireframe it goes beside it and in blue. Beside it, on one line, the table breathes better and the rows end up the same height. **B**
- The review name is a `button` that looks like a link: it cannot be opened in another tab or have its link copied. It was recently given its own URL (`/reviews/<id>`): consider a real link. **C**
- No empty state: with 0 reviews a table with only headers is drawn. Better "No reviews yet" with `+ Create review` (`ReviewsPage.tsx:93-128`). **B**

### 2.2 Wizard (wireframe 02)

- **Dates with a native `<input type=date>`:** the format depends on the browser (`01/01/2027` in Spanish), while the rest of the app uses `Jan 1, 2027`. Use the ADS `DatePicker`. **A** (visible in the video).
- The `Period under review` title sits 2 px further right than the fields. The wireframe separates the blocks with a thin line. **C**
- Steps: a visited step does not show "completed" (✓). **C**

### 2.3 Draft detail (wireframe 03)

- **No team under the person's name**; the wireframe puts it ("Delivery"). It would give context and explain the order of the tables. **B**
- Square peer chips (`Tag`), versus the rounded ones in the wireframe. A matter of taste; the ADS `Tag` is fine. —
- The reason for each assignment ("14 shared work items · 22 comments") only appears in a tooltip when hovering over the chip. It is the star argument for Teamwork Graph with the judges and it is barely visible. Show it in a small line under each chip or in a panel. **A**
- A per-row warning when someone has fewer than 3 peers (see D1). **A**

### 2.4 Insights of a review (wireframe 04)

- **No team under the name** in `Ratings by person` (as in 2.3).
- **Themes:** all with the same amber background. The wireframe distinguishes positive ones (green) from improvement ones (amber). With real mixed data it reads better. This asks the LLM to classify each theme, without scoring. **B**
- **Heatmap:** the signal is just a lozenge. The wireframe adds the sentence that explains it ("3 of 5 people below 3, all on this project…"). Without it, "Possible context issue" is not understood. **A**
- **Calibration:** it does not appear and does not say why (see PENDING §3). **B**
- A spinner of more than 6 s with no text: a skeleton of KPIs and table would make the wait shorter in the video. **B**

### 2.5 A person's answers (wireframe 05)

- Very faithful. The **pager** is what fails (PENDING §3).
- `Summary by Rovo` → `Strengths`: with only negative comments, the LLM writes "The comments do not name specific strengths". It is honest, but in the demo it looks odd. There are two options: have the summary also use evidence and high ratings for strengths, or not show the section if there is nothing. Changing the prompt requires approval (D-08). **B**

### 2.6 My reviews (wireframe 06)

- The cards follow no visible order. Proposal: by nearest deadline. **B**
- `My results` shows reviews with `— — —`, without explaining whether data is missing or hidden because of anonymity. **B**

### 2.7 Form (wireframe 07)

- **Question without descriptive text or help** (see D11): just "Execution". It is the screen that will be seen the most in the video. **A**
- **Empty panel** ("No suggestions found.", label `Recent activity`). It is solved by the seed data (D-07). Without suggestions, the "Suggested by Rovo" value proposition is not visible. **A**
- At 420 px it looks fine: the scale wraps and the buttons fit. "Far below" splits onto two lines; that is acceptable.

### 2.8 Insights across periods (no wireframe)

- HR's home page (see D19): KPIs at `—` and `Completion 0%` with an implicit red `−29%`. It is a bad first impression. **A**
- The "themes over time" block is missing from the capture (D-18 limits it to the last two reviews; with an empty `Test 2` it may not appear). Check it with seed data.

---

## 3. Functional, UX and accessibility improvements

### 3.1 Functional

| # | Improvement | Why | Prio |
| --- | --- | --- | --- |
| F1 | Validate each wizard step on `Next` | Today the error is found at the end (`Save review`). | B |
| F2 | Warn in Draft about people with < 3 peers (D1) | Without a warning, HR launches reviews that will never give results for that person. | A |
| F3 | Notify participants on launch (D2) | With no email or notification, the response rate depends on people coming in by themselves. | B |
| F4 | `Delete draft` (D12) | Cleanup and fewer mistakes. | B |
| F5 | Cache `listTeams` (minutes) and `timeoutSeconds` in the manifest | It is called on every save and in Insights, up to 40 pages; risk of exceeding 25 s. | A |
| F6 | Cache or persist the LLM themes per closed review | Today they are recomputed on every visit, also from managers: cost and latency. In Closed they do not change. | B |
| F7 | Hourly migrations trigger: make it daily or remove it | Resolvers already run `runMigrations`; saves about 24 invocations a day per installation. | C |
| F8 | Warning when writing a peer comment: "Avoid details that identify you" | Free text can self-identify the author (D-03). | B |
| F9 | Error states with `Try again` on all loads | Only the team selector has it (`ReviewsPage.tsx:92`, `MyReviewsPage:40`, detail); `ReviewLoadError.tsx` already exists. | B |
| F10 | A themes failure should not silently hide the block | `RecurringThemes.tsx:20` and `ThemesOverTime.tsx:26`: "no data" is not told apart from "error". | C |
| F11 | `React.lazy` in Insights | Bundle of 1.07 MB (309 kB gzip). | C |
| F12 | Show the assignment reason without hover (2.3) | It is the visible proof that Teamwork Graph is used, which scores in the TWG prize. | A |

### 3.2 Accessibility, medium and low impact

The high-impact ones are in [PENDING.md §4](PENDING.md#4-unfinished-improvement-proposals).

- `WizardSteps.tsx:61-66`: inside the `nav`, use `<ol>`. Add hidden text "Completed" or "Not available yet" on each step.
- `AssessmentForm.tsx:44-52`: when changing question, focus falls to `body`. Move it to the question title. `QuestionProgress.tsx:49-55` uses `progressbar` for a position: add `aria-valuetext`.
- `HeatCell.tsx:11-21`: the band is only visible through color (1.4.1). Add hidden text ("2.1, low") and a visible legend.
- `DataTable.tsx:61`: the first cell should be `th scope="row"`. `ScrollArea.tsx:6-8` needs `tabIndex=0`, `role="region"` and `aria-label`.
- `DistributionBar.tsx:32`: the screen reader reads "4 3". It should read "Rating 3: 4 people".
- `TeamCard.tsx` and `PeopleStep.tsx:84`: group with `role="group"` and check the visible focus of `Pressable`.
- `PeerChip.tsx:19-21`: the reason is only in a tooltip over the chip and does not reach keyboard users.
- Spinners with the generic text "Loading" (`App.tsx:49`, `MyResultDetail.tsx:33`, `SettingsPage.tsx:23`).
- Modals: the error is not in an always-mounted `alert` region (`CloseReviewModal.tsx:28`).
- `ContextSignal.tsx:12` and the `—`: add hidden text "No data".
- `FormActions.tsx:8`: "Couldn't save" is missing from the saving state.

### 3.3 Ideas to score with the judges

Criteria: technique, design, impact, innovation and presentation, 20% each.

- **Visible Teamwork Graph** (TWG prize): the assignment reason in view (F12) and, in the evidence panel, the source type with its icon (Jira, Confluence, PR, Goal), as in wireframe 07.
- **Rovo agent** (Agents prize): show in the video the 4 questions of CID-26, above all "Is there any project where low ratings are concentrated?", which connects to the heatmap. Check that the agent answers well as a participant, not only as HR.
- **Impact:** in Insights across periods, a summary sentence at the top ("Ratings with evidence rose from 40% to 67%") tells the "decisions backed by evidence" story better than the table.
- **Design:** own icon for the app and the agent (task I; done on 2026-12-05, see `SLICES.md`), ADS dates (2.2) and real question texts (D11).
