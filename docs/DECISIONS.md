# Open decisions

> Do not resolve them by inventing answers. If a slice needs one, add a `TODO` in the code with `D-xx` and ask the product owner before continuing. A decision can be closed with an answer in a comment on the [Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) or in [CID-26](https://one-atlas-aklz.atlassian.net/browse/CID-26).

| ID | Decision | Blocks | Status |
| --- | --- | --- | --- |
| D-01 | **Invitations on launch:** how are they sent (Jira notification, copied link, another mechanism) and with what text? The Definition only says "invitations are sent". | FV-2 | Closed (2026-11-30): no email; tasks appear in My reviews. A cut relative to the Definition |
| D-02 | **Automatic closing at `windowCloses`:** `scheduledTrigger` (no user context) vs an event with context and explicit impersonation. | FV-5 | Closed (2026-11-28): hourly `scheduledTrigger` that closes by date |
| D-03 | **Calibration vs anonymity:** the Open/Closed screen includes "reviewer calibration (HR admin only)", but peer answers are anonymous. What exactly is shown to HR without revealing authors? | FV-5, FV-6 | Closed (2026-11-28): absolute anonymity; calibration only shows aggregates |
| D-04 | **Origin of `managerAccountId`:** closed as the `reports-to` relationship of `AtlassianUser` in Teamwork Graph. | FV-1, FV-2 | Closed (2026-12-01): HR picks the manager by hand in People of a Draft (see the body of D-04) |
| D-05 | **Scope of `View answers`:** the full per-person answers page is marked NICE TO HAVE. Is it implemented in the MVP or replaced by an inline panel in Insights? | FV-4, FV-5, FV-8 | Closed (2026-11-28); superseded by D-19 (2026-11-30): full page with URL, breadcrumb and arrows |
| D-06 | **HR group and team source:** HR group configurable by site administrators (FV-0); team source closed as Jira Teams from Teamwork Graph. | — | Closed |
| D-07 | **Seed data:** which users, teams, work items, pages, PRs, goals and dates will be created so that the assignment and the evidence are credible. | FV-1, FV-7 | In design (2026-12-08): sample data inside the app, option B, button only (not on install); see "D-07 — Sample data inside the app" |
| D-08 | **Rovo:** final suggestion/summary prompts, actions to register and the multi-product compatibility needed for the agent to see Jira + Confluence + Bitbucket + Goals. | FV-3, FV-4, FV-6 | Partial (2026-11-29): `rovo:agent` + `action` modules; Forge LLM accepted under the "by Rovo" label in suggestions and summaries, with its cost and the major version. Prompts approved on 2026-12-01. Pending: feasibility of Bitbucket and Goals |
| D-09 | **Question template:** the Definition asks for 5 competencies but does not name them. Confirmed by the user: `Execution`, `Delivery`, `Collaboration`, `Communication`, `Ownership`. Revised on 2026-12-10: competency and question are separate, Insights groups by competency and HR admin can create competencies (see "D-09" below). | FV-1 | Closed (2026-12-10) |
| D-10 | **Collaboration signals (FV-2 assignment):** where they are read from and what counts within the period. | FV-2 | Partial (2026-11-30): Jira work items and comments and goals from curated Teamwork Graph queries; pages with Confluence CQL. No manual steps for the reviewer. Pending: co-edited pages in Teamwork Graph; goals are not filtered by period |
| D-11 | **Content of the `Review rules` accordion:** the Definition and the wireframes only show the title, closed. Texts approved by the user; **they must be reviewed if any rule changes** (see "D-11" below). | FV-1 | Closed (2026-12-01) |
| D-12 | **Peers in the review detail:** what HR sees about assigned reviewers in Draft, Open and Closed. | FV-2, FV-5 | Closed (2026-11-29) |
| D-13 | **Projects, client and context signal:** what a project or client is, what its filter does and when the heatmap signal fires. | FV-5, FV-6 | Closed (2026-11-30) |
| D-14 | **Shape of the calibration:** wireframe 04 shows reviewer names with their average, which is incompatible with D-03. | FV-5 | Closed (2026-11-30) |
| D-15 | **Insights formulas:** KPIs, `Evidence` per person, overall gap, scope of themes and color bands. | FV-5 | Closed (2026-11-30) |
| D-16 | **Generation of summaries and themes:** when they are generated, whether they are persisted and under which label (the trigger has no user to read names). | FV-5, FV-6 | Closed (2026-11-30) |
| D-17 | **Undefined FV-5 texts:** hidden data, evidence count, closing modal, `Self-review` column and loading and error states. | FV-5, FV-6 | Closed (2026-11-30) |
| D-18 | **Insights across periods:** formulas, previous period, theme trend, anonymity by difference and texts the Definition does not cover. | FV-9 | Closed (2026-11-30) |
| D-19 | **FV-8:** `evidence items` count, URL of the answers page, arrows and texts the Definition does not cover. | FV-8 | Closed (2026-11-30) |
| D-20 | **Access point:** `global:ui` instead of `global:fullPage`. | FV-0, FV-7 | Closed (2026-12-01) |
| D-21 | **Questions suggested by Rovo:** the Definition does not include drafting questions among what the AI does. | FV-10 | Closed (2026-12-10) |
| D-22 | **Rovo questions across projects and teams:** which data the agent may give about projects and teams, and whether a Project Manager role exists. | FV-11 | Partial (2026-12-17): two actions decided; Project Manager role open |

## Closed decisions

### D-11 — `Review rules` texts (2026-12-01)

Approved by the user; they do not come from the Definition (which only gives the title) or from the wireframes. They live in [`reviewRulesTopics.ts`](../static/frontend/src/features/reviewWizard/components/reviewRulesTopics.ts).

Presentation chosen by the user (2026-12-01): an accordion closed by default with four headlines (`Who reviews whom`, `Anonymity`, `Evidence and AI`, `Timeline`), each with a topic icon on the left and, on the right, an icon-only button (outlined information icon) that opens its popup.

> **2026-12-17, user decision (replaces "closed by default"):** the accordion starts **expanded** and can still be collapsed. This departs from the Definition and the wireframes, which show it closed; Improvements v3 does not mention it. In `ReviewRules.tsx` (`useState(true)`).

**Review them whenever anything they state changes.** Such a change includes updating the text (with user approval) or confirming that it is still true:

| The text states | Review if this changes |
| --- | --- |
| Self-review and up to 3 peers according to the period's collaboration | The assignment (`src/assignment`, D-10) |
| Maximum 3 peer reviews per person | The load limit |
| In Draft HR sees and removes peers, does not add | D-12 or Draft editing |
| `Peer A/B/C`, never by name | D-03 or the labels |
| The manager never reviews as a peer | The choice of manager (D-04) or `assignPeers` |
| Peer results only with 3 of 3; with fewer than 3 assigned there are none | The threshold (`listPeerEligibleReviewees`) |
| Managers see their reports' results, with the same rules | The scope of the `MANAGER` role in insights (D-04) |
| Teams and spaces with 3 people or more | The aggregates threshold (D-15, D-18) |
| Evidence required on 1 and 5 for peers; optional in Self | Evidence validation |
| Rovo suggests and summarizes; it does not score or rank | The agent or the prompts (D-08) |
| Evidence types (Jira, Confluence, Bitbucket, Goals, Loom videos) and that reviewers can search the reviewee's work | The evidence sources or the evidence search (2026-12-15 entry above; sentence approved and in the accordion) |
| Draft → Open → Closed; nothing editable after launch | The states |
| Automatic closing or `Close review`; each person sees their results | D-02, `Close review` or My results (D-19) |

The text does not mention invitations (they are not sent, D-01): if that changes, consider adding it.

### D-22 — Rovo questions across projects and teams (FV-11, 2026-12-17)

**Source:** the Definition's "Role of AI" lists *"Detect recurring themes in comments"* and *"Flag possible context issues by project or customer"*, and forbids *"Rank people by performance"*; *"Team or project aggregates are only shown with 3 or more people"*; general insights show *"teams over time (heat map); themes over time"*. Roles are only HR admin, Manager and Participant.

**Decided by the user:** option A of the design (`.claude/plans/rovo-projects-teams.design.md`): two new actions over the reviews of general Insights (`LAST_3_REVIEWS`, same scope).

- `get-project-signals`: per project (3 or more people), lower competencies in the latest review, latest signal and in how many reviews it had one. Flagged projects first, then by name. With no cross-period comparison, up to 3 visible closed reviews.
- `get-team-overview`: competencies `HIGHER` / `SIMILAR` / `LOWER` against everybody the viewer may see in the latest review (the whole review for HR admin, their reports for a manager), trend `RISING` / `STABLE` / `FALLING` from the team heatmap, and team themes with their trend. Themes get the time left of a 45 s budget (an action has 55 s); if none is left or they fail, the rest is answered. An unknown team always leads to the list of teams, even with only one.
- Words only; the step is 0.2, the same as `Slightly lower`. The only numbers are counts of reviews.

**Open:** `TODO(D-22)` a Project Manager role (for example a Jira project lead seeing the aggregates of their projects) is not in the Definition; to decide after the contest.

`Review rules` (D-11) checked: the accordion already says what Rovo does and does not do; no change.

### D-21 — Questions suggested by Rovo (FV-10, 2026-12-10)

User decision; it extends the "Role of AI" table of the Definition, which does not include drafting questions. It is recorded here and Confluence is not changed.

- In the Questions step of the wizard, HR admin describes in a text what they want to measure and Rovo (Forge LLM) proposes 5, 8 or 10 questions with help text and competency. HR ticks the ones they want and adds them to the end of the list or replaces the list (with confirmation). They can ask for changes in natural language up to 5 times; the ones already chosen are kept and not repeated.
- **The template is kept** with its 5 competencies as a starting point. The list moves to a compact format: one row per question (number, text, competency, move up, move down, Edit, Remove); Edit opens the usual fields. (Row actions replaced on 2026-12-10 by `Edit` and a `…` menu, "Common visual system", P-2.)
- **New competencies are allowed**; they are marked `New competency` (computed in the backend with `competencyKey`) because they are not compared with previous periods.
- Neither the text nor which questions came from Rovo is stored. Only HR's text, the changes, the questions already chosen and the existing competencies reach the LLM; never people, teams or answers. Logs only carry a code.
- Rovo does not score: the scale stays fixed at 1–5 and the backend discards suggestions that ask for ratings or compare people.
- Out of scope: filling in the Details name and dates from the text (phase C of the proposal), discarded by the user.
- Sample data: keeps using the template questions.
- Cost: there is no server-side cap on calls; the limit of 5 changes is in the UI. This is accepted because only HR admin can call, each call is bounded (3000 tokens, 20 s) and it is never called on load (security review, 2026-12-10).
  - The cap was 1500 tokens and was raised to 3000 on 2026-12-12: in david-dev the answers were being cut off (`max_tokens`), especially when refining or asking for 10, and the assistant showed "Rovo couldn't draft questions". Successful attempts used between 766 and 2103 tokens; the visible text is considerably shorter.
- `Review rules` (D-11): "Rovo can suggest review questions. HR admins choose and edit them." is added in "Evidence and AI". Approved by the user (2026-12-10).
- Specification and mockups: https://claude.ai/artifact/6S9EX1vEocKvKcdrFMFVpS

### D-20 — Access through `global:ui` (2026-12-01)

User decision. The app opens from the app switcher; `global:fullPage` is dropped. Because `global:ui` only supports UI Kit, the menu is Atlassian's native one (`static/shell`, with the entries the backend allows for the role) and the Custom UI runs in a `Frame`, with one route per section. The Definition does not describe it (section 08 talks about a "full page in Jira") and the user decided not to note it there. Still to verify: that it can be installed by link from `production`.

### D-19 — My results and the answers page (FV-8, 2026-11-30)

The user authorized starting FV-8 without having closed FV-0…FV-7 and decided: `evidence items` adds up the evidence of the self-review and of peers (the latter only with 3 of 3, only the figure, D-03); the answers page has a real URL with `view.createHistory` and replaces the panel of D-05. They accepted as provisional, with no backing in the Definition or the wireframes, the texts and rules of [`contracts/block5.md`](../.claude/plans/contracts/block5.md). After seeing it on the site they decided that the summary's `Context` is not shown in My results: it comes from the project signal, which is computed from peer ratings (D-03).

### D-18 — Insights across periods (FV-9, 2026-11-30)

The user accepted the fifteen proposals (Q1–Q15) of [`contracts/block4.md`](../.claude/plans/contracts/block4.md) and authorized starting FV-9 without having closed FV-0…FV-7. They do not come from the Definition or the wireframes (there is no wireframe for this screen). Summary: D-15 formulas per review; "previous period" = the previous closed review shown; the gap requires 3 people; themes only from the last two reviews, not persisted, with a trend at ±10 points; subtraction between teams and 5.0/1.0 averages are accepted as long as `View answers` exists; provisional English texts; the app opens on `Insights` again. Table headers `Competency`, `Team`, `Review` and `Period`, confirmed by the user on 2026-11-30.

> **2026-12-10, Rovo summary sentences in Insights: tried and removed (user decision).** Forge LLM sentences stored under the KPIs and charts were implemented and tried in aklz (commit 7596426). Once the user saw them, they dropped them: they added nothing the chart did not already say and the user did not like how they looked. They were removed entirely (backend, table, frontend and the D-11 text change). The per-competency change "3.0 ↑ 0.1" next to each mini chart is kept, computed in the backend without AI (wireframe v2, block 06).

### D-03 — Absolute anonymity of peer reviews

No reviewer —including HR admin and manager— can be told which people wrote a peer review. It is an absolute rule: no resolver, DTO, UI log, export or screen may include the `accountId` (or any equivalent identifier) of the author of a peer answer. Peer answers are identified only by stable `Peer A/B/C` labels generated in the backend. Reviewer calibration, when implemented in FV-5/FV-6, may only show aggregates, never authors.

### D-04 — Manager from Teamwork Graph

> **2026-12-01, user decision (replaces what came before):** the manager is picked by hand in the People tab of a Draft (HR admin only), among the site's users; it can be removed. Details in [`contracts/block6-manager.md`](../.claude/plans/contracts/block6-manager.md). Rules: nobody is their own manager; the manager is never a peer reviewer of that person (if they were, the whole assignment is recomputed and a notice is shown); re-saving the Draft in the wizard keeps the managers. The manager role only counts for reviews that are not in Draft. A manager sees in `Insights` the `Reviews with your team` block (Open and Closed) and, when opening one, only their reports, with no calibration (routes `/insights/reviews/<id>` and `/insights/reviews/<id>/people/<personKey>`). Texts approved by the user: `Select a manager`, `Reviews with your team`, `A person can't be their own manager.`, `Peers were reassigned because the manager was one of them.`, the `Insights` > review breadcrumb and the errors `Unable to save the manager`, `Unable to load your team reviews` and `Unable to load insights`; with them, the two new sentences of `Review rules` (D-11). A review with an HR admin who is also a manager gives them their HR scope. The manager candidate's `accountId` only travels in `searchUsers` and `setManager`. Not verified on the site: the manager's view (it needs a second account and a launched review).

> **2026-12-02, at the user's request (manager picker):** the People tab loads once, when opened, the first users of the site (up to 100, active and of type `atlassian`, sorted by name) and every row shows them when the picker is opened, without typing. Typing still searches Jira. On selecting, the row shows the name immediately and only that row is locked while saving; saves run one after another so that an old response does not overwrite a more recent choice. The menu opens upwards if it does not fit below. If the site has more than 100 people, the rest are found by typing. Technical detail in [`contracts/block6-manager.md`](../.claude/plans/contracts/block6-manager.md).

> Revised on 2026-11-28 (spike S1): the `reports-to` relationship was not found in the Teamwork Graph catalog. In the MVP the manager stays unresolved and no query is registered. The following text is the original decision.

Each participant's `managerAccountId` is obtained from the `reports-to` relationship of `AtlassianUser` in Teamwork Graph. No user field is added, no manual selection is requested in the wizard and no new state is invented. If a user has no manager in the graph, the field stays unresolved and this is documented in the slice report.

### D-06 — HR group and teams from Jira Teams

The `HR_ADMIN` role is resolved by membership of a configurable Jira group. By default `administrators` is used, which is the site administrators group verified in `one-atlas-aklz` (not `jira-administrators`; this site uses `jira-admins-one-atlas-aklz` for Jira permissions, but the Definition says "site administrators"). Only site administrators can change the group name through the `setHrGroup` resolver; the configuration is persisted in Forge SQL and the backend reads it on every identity resolution. *(Superseded on 2026-12-01: see the next note; the default value and the UI change.)* The canonical source of teams for the People step is **Jira Teams from Teamwork Graph** (`AtlassianTeam`); Jira groups are not used as teams in the MVP.

> **2026-12-01, user decision:** `Settings` screen so that Jira administrators decide who the HR admins are; it replaces "The configuration UI is not invented". The design and the texts were approved (`Settings`, `HR admin group`, `Members of this group can create, launch and share reviews and see all insights.`, `Save`, `Settings saved`). No initial-data screen: the app does not need it and with its permissions it cannot create users, teams or work; the demo data stays in D-07.
>
> Changes to the original text: "Jira administrator" is whoever has the global `ADMINISTER` permission (`/rest/api/3/mypermissions`), not membership of the `administrators` group, which does not exist on new sites (they use `org-admins`, `site-admins` and `jira-admins-{site}`, according to the [default groups documentation](https://support.atlassian.com/user-management/docs/default-groups-and-permissions/)). While no group is saved, Jira administrators are HR admin; with a saved group, only its members. `setHrGroup` only saves groups that exist. `Settings` appears in the menu only to Jira administrators. Not verified on the site: that `groups/picker` and `mypermissions` work with the current scopes; the menu is not updated until reload after saving.
>
> **Updated on 2026-12-01, at the user's request:** the wizard and Insights show all the site's teams that the person querying can see, not just their own (an HR admin does not have to belong to the teams they review). The curated queries do not list them, so a persisted Cypher query is used, `MATCH (team:AtlassianTeam) RETURN team`, registered with user authorization for the app (`queryKey` `b859d83d-3381-451b-836f-cb26fe862e05`) and run with `customQuery` as the current user. In the Query Builder it returned the 23 teams of `one-atlas-aklz`. Risks: the API is in Preview; the query is immutable. **Checked 2026-12-15/16 (user):** the key belongs to the app, not to the site where it was registered: with the `production` link on `david-deiser-market` the team search and saving a review work. The code holds no site or cloudId.
>
> **2026-12-08, user decision (arises from D-07):** the `HR admin group` selector becomes multiple. It includes a fixed option "Jira administrators", checked by default, which means "whoever has the global `ADMINISTER` permission", whatever their group. Any other existing Jira group can also be chosen. Whoever meets any of the checked options is HR admin. Why a fixed option and not groups by name: in `one-atlas-aklz` the Jira administration groups are `jira-admins-one-atlas-aklz`, `site-admins` and `administrators`, but the names change from one site to another and the public API does not allow listing who is granted a global permission. It replaces "While no group is saved…". Pending: approve the label of the option and of the selector, and migrate the single group stored today (`hr-group`).

### D-09 — Question template

> Updated on 2026-11-29 with the names confirmed by the user.

~~The template has five questions, all filled in, with the same text in title and competency.~~ Superseded on 2026-12-10.

> **Revised on 2026-12-10 (user decision).** With identical title and competency, each question was a single word and any rewritten question showed up in Insights as a new competency. The Definition already separates `title`, `helpText` and `competency` in `Question` (section 07) and talks about "Average peer rating by competency". From now on:
>
> - **Competency** is the category and **Question** (`title`) is the sentence being rated. Insights always groups by competency: if several questions share a competency, the average of all of them is taken. This applies to Self vs peers, the per-project heatmap and the comparison across periods. A person's answers and My results still go by question, with the competency on top.
> - **HR admin can create competencies** by typing them in the wizard's selector (`CreatableSelect`). There is no screen to manage them: a competency exists as long as some question uses it. The `listCompetencies` resolver suggests the template's first and then the ones already used, in alphabetical order. It is stored with whitespace normalized and grouped case-insensitively.
> - **Template** (real values, not placeholders):
>
>   | Competency | Question | Help text |
>   | --- | --- | --- |
>   | Execution | Plans and completes their work with the expected quality. | Think about how work was broken down, estimated and finished in the period. |
>   | Delivery | Delivers what they commit to, on time. | Think about commitments, deadlines and how scope changes were handled. |
>   | Collaboration | Works with others to reach shared goals. | Think about shared work items, reviews and help given to the team. |
>   | Communication | Shares information and context clearly and on time. | Think about comments, pages and updates others relied on. |
>   | Ownership | Takes responsibility for outcomes and follows problems through. | Think about issues they picked up, unblocked or saw to the end. |
>
> - Questions added with `+ Add question` start empty, with placeholders `e.g. Delivers what they commit to, on time.` and `e.g. Think about commitments, deadlines and scope changes.`
> - The test data adds a sixth `Collaboration` question ("Gives useful and timely feedback on others' work.") so that the average of two questions within one competency is visible.
> - Accepted risk: a typo creates a new competency. Renaming or merging competencies is out of scope.
>
> No D-11 rule changes.

The backend still does not persist empty rows.

### D-12 — Peers in the review detail

Closed on 2026-11-29. Replaces what came before about labels and reasons in the review detail.

- In Draft, HR sees the real name and the reason of each assigned reviewer, without an A/B/C label and in alphabetical order by name. Never the `accountId`.
- In Open and Closed no names, reasons, labels or `assignmentId` are sent: only the `x of 3` count (submitted over non-withdrawn peer assignments), computed in the backend.
- Peer answers are identified with `Peer A/B/C` (D-03). No DTO joins a name or `assignmentId` from the Draft list with a `Peer` label.
- FV-5 must not expose `assignmentId` alongside answers.
- Accepted limitation: an administrator who takes part in the review sees who will review them.

The A/B/C labels are not reproducible: `assignPeers` shuffles them with a cryptographic generator, unrelated to `reviewId`, `revieweeId` or the score. They are stable because `peerLabel` is persisted; a recomputation in Draft can change them. The Draft list is sorted by name (ties broken by `assignmentId`), never by label or score.

### Evidence from the whole Teamwork Graph (2026-12-12, user decision)

- Evidence must be related to each question and searched through Teamwork Graph, using everything it offers and its relationships: not only work items and comments, also Confluence, Loom and the rest.
- It extends the Definition, which lists *"work items, pages, PRs, goals"*: Loom (videos and meetings) is not there. Confluence is not changed.
- Scopes added to the manifest: `read:graph:video:loom` and `read:graph:meeting:loom` (without the scope, the graph returns empty without an error). Requires a deploy and updating the installation.
- Installation in Confluence (user, 2026-12-12): the app is installed again in Confluence of `one-atlas-aklz` (`david-dev`, version 13), alongside the Jira one. This revisits the idea of removing it (D-08, 2026-12-01). `one-atlas-odqd` stays at version 12 and is not used for testing.
- Pending: design of the single collection and of the choice per question, evidence type for Loom and new screen texts. Review `Review rules` (D-11) when implementing it.
- **Design approved by the user (2026-12-15)** (the spec was removed from the repository on 2026-12-16; this entry is its summary): Loom is a new evidence type `LOOM` (videos created by or linked to the reviewee, read from the graph, archived ones dropped). The "Suggested by Rovo" panel gets a search box (lexical, accent- and case-insensitive, title and description, no LLM, text capped at 100 characters) and type filters with counts (`All`, `Jira`, `Confluence`, `Loom`, `PRs`, `Goals`). The sources are read once per reviewer, reviewee and period and kept 15 minutes in the Forge SQL table `evidence_collection` (key includes the reviewer, because the graph runs with the reviewer's permissions; an entry is never kept when a source failed; `fetched_at` is an ISO text like `seen_at`). Rovo now reads up to 40 items of that collection instead of 10 per source. `description` and `activityDates` never reach the client. The "draft the comment with Rovo" button stays out and still needs its own decision.
- **User decisions after the review (2026-12-15):** (1) a pasted Loom link is merged by video id, without changing D-08: a pasted link to a video already listed ticks that item, typed `LOOM`, and any two links to the same video count as one item; a Loom link that is not in the list stays a `LINK` accepted without a period check. (2) A collection read while a source failed (for example a site with no Loom workspace) is kept for 2 minutes instead of not at all, so the graph is not read again on every keystroke; a complete one is still kept 15 minutes, and nothing is kept when every source failed. `evidence_collection` has a `fresh_for_ms` column for this.
- Review rules (D-11) — **sentence approved by the user (2026-12-15) and added to the accordion**, in "Evidence and AI", after "Rovo suggests evidence and summarizes answers. It never gives ratings or ranks people.": "Evidence can come from Jira, Confluence, Bitbucket, Goals and Loom videos, and reviewers can search the work of the person they review."

### D-08 — Rovo and evidence (partial, 2026-11-29)

Confirmed by the user:

- Forge LLM (Claude model) is used under the "by Rovo" label in the summaries and also in the suggestions, where it chooses and orders evidence per question. The cost and the major version are accepted with admin approval. The LLM never scores or ranks people.
- The **Suggested by Rovo** panel must suggest from the four sources: Jira, Confluence, Bitbucket PR and Goals. Evidence remains limited to `periodFrom..periodTo`.
- **+ Add evidence by link:** links to Jira or Confluence on this site are verified against the period and rejected if outside it; external links are accepted without checking the date.

Also confirmed (2026-11-29): suggestions come only from Teamwork Graph, with no search calls to Jira or Confluence; Confluence uses `atlassianUserWorkQuery` if a test on the site confirms it. Exception: a hand-pasted link is verified with a one-off call to Jira or Confluence. It is accepted that in Jira only the creation and resolution dates count (TWG does not expose the update date), so an issue that was only updated in the period is not suggested.

Revision of D-10 (2026-11-29): the FV-2 peer assignment will also move to Teamwork Graph, instead of the current REST/CQL searches. Pending the same test on the site: comments and co-edited pages may not be equivalent.

Test in `david-dev` (2026-11-29): work items, comments (with date and author) and Confluence pages confirmed in Teamwork Graph through `atlassianUserWorkQuery`. Not verified: resolution date, pull requests and goals. Details in [`contracts/block2.md`](../.claude/plans/contracts/block2.md).

Texts and limits of the evidence panel confirmed on 2026-11-29: the "Resolved" section of [`contracts/block2.md`](../.claude/plans/contracts/block2.md). They do not come from the Definition or the wireframes.

Pending: the open questions of [`contracts/block2.md`](../.claude/plans/contracts/block2.md) (panel texts, limits, undatable links, period approximations and evidence that could identify the peer author). The feasibility of Bitbucket and Goals has only been checked in documentation.

Pending after W6 (2026-11-29):

- **D-10:** partly resolved on 2026-11-30 (see "D-10 — Signals from Teamwork Graph").
- **D-08:** confirmed by the user: the `Link` label for external links and that Jira comments count when suggesting work items. Also the texts `1 item attached` and `A 1 needs evidence.`. The Rovo action identifies the user from the context; `reviewId` and `questionId` are optional and, if there are several options, it returns the list of their own assignments (details in [`contracts/block2.md`](../.claude/plans/contracts/block2.md)).

> **D-08, Confluence links (2026-12-01):** a hand-pasted Confluence link is accepted without checking the period, like an external link (type `LINK`). User decision so that the Confluence installation can be removed; it departs from the period-only evidence rule. Suggested pages are still verified, against Teamwork Graph.

> **After the 2026-12-01 reviews.** User decisions: the summary's `Context` is written in a separate LLM call, which receives only the project signals (D-19); the `Strengths` and `Where to grow` call no longer receives signals or `Peer` labels. The assignment depends on what the person saving the draft can see, because everything is read with their permissions: two HR admins may get different peers and reasons; this is accepted for now.
>
> **Review pending at the end of development (requested by the user):** complete flow, permissions, who the HR admins are and how teams and users are obtained.
>
> **Not verified, before `production`:** that Teamwork Graph applies Confluence page restrictions to whoever queries (titles in suggestions and co-editing counts); that it works on a site where the app was never in Confluence; and that a summary saved before the label filter does not contain them.

### D-10 — Signals from Teamwork Graph (partial, 2026-11-30)

> Updated on 2026-12-01, by user decision to read everything from Teamwork Graph: co-edited pages come from `atlassianUserWorkQuery` (pages created before the end of the period and modified since its start; 4 pages of 25 items per user), no longer from CQL. Tested in `david-dev` that the graph returns pages of other users without the app installed in Confluence, and that installation was uninstalled. It is not verified what the graph counts as a person's "work" on a page.

Test in `david-dev` (2026-11-30) with this app: `atlassianUserAssignedJiraWorkItems` and `atlassianUserReportedJiraWorkItems` return recent work items of **other** users (100% of those Jira has). The old sample work items are not indexed (accepted).

- Shared work items and cross comments come only from Teamwork Graph (`jiraWorkItemComments` for comments). Pages (CQL) and goals do not change.
- **Shared work item:** both are assignee or reporter (it is in the `assigned` or `reported` queries of both).
- **Cross comment:** a comment by one of them, within the period, on a work item of the other.
- **Period:** Teamwork Graph does not expose the update date, so the evidence rule (D-08) applies: a work item counts if `createdAt` or `resolvedAt` falls within `periodFrom..periodTo`, or if it has a comment from either user within the period.
- **Limits per computation:** 30 users; 2 pages of 25 per user and query; comments of 40 work items (first those with the most users and then the most recent by creation or resolution), 4 pages of 25 each. A work item with no date in the period and outside those 40 does not count.
- If any query fails, saving the draft returns an error; it is not computed with zeros.

### FV-2/FV-3 texts and rules (2026-11-28)

Confirmed by the user; they do not come from the Definition or the wireframes. Details in [`contracts/block1.md`](../.claude/plans/contracts/block1.md): assignment reason for pages and goals, Launch modal, removal of the subtitle about emails, `Submit` button, Self form, answering allowed while the review is Open (without validating the date window) and no editing after submitting.

### Rules and texts of 2026-11-30

Confirmed by the user; they do not come from the Definition or the wireframes.

- **FV-5 and peer evidence (D-03):** not shown one by one; only how many answers carry it. Resolves question 7 of [`contracts/block2.md`](../.claude/plans/contracts/block2.md).
- **Suggestions (D-08):** chosen by title only.
- **Fallback label (D-08):** if the LLM does not choose the suggestions (down, slow, invalid or empty output, or unreadable names), `SuggestEvidenceResponse.selectedByRovo` is `false` and the panel shows the neutral label `Recent activity` and the sentence `<Name>'s recent work between <from> and <to>. Tick what supports your rating. Open any item to check it.` (Self: `Your recent work between …`). Replaces point 3 of "Resolved" in `block2.md`. Evidence attached from the panel keeps `suggestedByRovo`.
- **Submit confirmation:** modal with title `Submit review?`, body `You can't edit your answers after submitting.` and buttons `Cancel` and `Submit`.
- **Rovo action with identifiers that are not the actor's own:** if they match nothing of the actor's (nonexistent, made up or someone else's) they are all ignored and the list of their pending assignments is returned, even if there is only one option. The response is the same for a nonexistent id and for someone else's. With nothing pending, `NOT_FOUND`; without an actor, `FORBIDDEN`. The UI resolvers do not change.
- **Current texts and prompts:** accepted provisionally and to be reviewed over time. D-08 remains open.

> **D-08, prompts (2026-12-01).** The user approved the agent's prompt and suggested questions (`manifest.yml`); the internal prompts for summaries, themes and suggestions stay as they were. The previous one rejected its own question about projects because it contained "ratings", against the Definition (pointing out possible context problems). The suggested question no longer says "client" (D-13).

### FV-5 and FV-6b (2026-11-30)

Confirmed by the user and cross-checked with the Definition on 2026-11-30. Fills in what the Definition does not define. Details in [`contracts/block3.md`](../.claude/plans/contracts/block3.md).

- **D-02, closing time:** the review closes once the day of `windowCloses` has passed, in UTC.
- **D-13:** project = Jira project with work items in the period, no client; the filter limits to its members; signal if more than half of the eligible members have a peer average below 3, `Low evidence` if under 50%. If it does not work on December 15, the heatmap and the project filter are removed.
- **D-14:** calibration grouped by the reviewer's team (minimum 3, with complementary suppression), without names or `Pattern`. Revised (W12): only sent when the review is Closed, because in Open comparing two readings made it possible to attribute peer answers (D-03). It deviates from the Definition, which asks for it in Open and Closed; minor accepted risk: with very small groups, a single reading could bound ratings. Noted in the Definition on 2026-11-30. Second revision (2026-11-30, user decision): calibration shows only participation per reviewer team (team, number of reviewers and peer reviews submitted over expected). The average given, the comparison with other reviewers and the percentage with evidence across the chain are removed. Reason: they leaked anonymity (D-03), because with a single reading in Closed a team with an average of 5.0 or 1.0 allows attributing a `Peer` label. This removes the rating-bounding risk accepted above. Kept: HR admin only, Closed only and a minimum of 3 reviewers with complementary suppression. Noted in the Definition on 2026-11-30.
- **D-15:** the formulas, the scope of themes and the bands of the D-15 table of `block3.md` are accepted.
- **D-16:** summaries are generated when the review closes, as the Definition asks (queued; the names used to draft are read as the app, without checking yet), and there is no summary without 3 of 3. Themes are recomputed on every visit, not persisted, and labeled "by Rovo". **Revised (2026-12-02, user):** themes are only shown when the review is Closed. They are generated once per review over all its people on the first visit and stored in `review_themes`; the team and project filters only count the mentions in their scope (minimum 3 people) and do not call the LLM. Those of Insights across periods are stored in `cross_period_themes` by reviews and submitted people. Reason: LLM spend and different themes on every visit. The Definition does not say whether themes are stored; only `PersonSummary` is in its data model.
- **D-17:** the texts proposed in `block3.md` are accepted as provisional.
- **HR reviewee:** an HR admin can see the anonymous peer answers about themselves.
- **(Superseded by D-19) `View answers` panel:** only `Back to insights`, with no breadcrumb or arrows. It shows the self-review's comment and clickable evidence; for peers, the comment and how many answers carry evidence.
- **Colors:** the Atlaskit rules, theme and styles govern (ADS components and tokens, self amber and peers teal as in `AGENTS.md`). The per-rating color of wireframe 05 is not copied.
- **Brand colors in charts — revised (user, 2026-12-05):** replaces the one below. Charts use the brand hex values of block 10 of [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (improvement proposals), not ADS tokens: Self Amber `#F4A62A` (Amber 700 text `#9A5A00`), Fair Teal `#109A90` (Teal 700 text `#0B7A74`), Teal 300 `#7FD1C9` and `#DDF3F1` for light fills, previous periods and the heatmap (`Clearly lower` / `Slightly lower`; `#F1F2F4` for `Similar or higher`), Rovo Violet `#6B5BD2` only for AI, Ink `#172038` for text inside charts. Never red or green in charts. The hex values live in a single chart palette module; the rest of the UI (buttons, links, tabs, badges, lozenges, messages) stays on ADS tokens. Exception to the "colors from ADS tokens" rule of `CLAUDE.md`, only for charts, logo and illustrations. Visual reference: the images of block 10 on that page. Implemented in `897f8f7` and `90b1e40` (palette in `static/frontend/src/components/chartTokens.ts`).
  - **User answers (2026-12-05):** hex for any chart and tokens for the rest; Rovo containers use ADS's AI tokens (replaced on 2026-12-10 by "Common visual system", P-1) and violet only in the icon and in chart elements; in `Pending reviews` the current text of the closed-review message is kept (block 07), not the notice in the image; the icon goes as the manifest `icon` in `global:ui` and in the Rovo agent.
  - **Dark theme (user, 2026-12-15), pending confirmation of the colours:** the brand hex values did not follow Jira's dark theme, and the heatmap showed light text on light fills. The chart palette now has a light and a dark set; every colour is a CSS variable (`--fv-chart-*`) switched by `html[data-color-mode="dark"]`, and the light set is unchanged. Dark teals come from the logo on dark backgrounds in [Brand identity and logo](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/4325381/Brand+identity+and+logo) (`#A6E8E1`, `#2EC4B6`, `#14B3A6`); the page defines nothing else for dark, so these are proposed by the implementer: heatmap `Clearly lower` `#14B3A6` with dark text, `Slightly lower` `#1D4F4B` and `Similar or higher` `#2C2E33` with light text; previous KPI bars `#177E76` under the latest in `#2EC4B6`; peer text and the company dot outline `#A6E8E1`; Self amber unchanged; Rovo violet `#9F8FEF`; chart text `#DEE4EA`. Code: `static/frontend/src/components/chartTokens.ts`.
  - **Pending confirmation:** how to apply "the logo works as a legend for all charts" (today: same colors in logo and legends, without drawing the logo) and whether the name *fairview* in Outfit SemiBold is used anywhere in the app (the title is painted by Jira from the manifest). Texts of the tooltips and of the sentences under the general Insights charts, proposed by the implementer. `Completion` label in general Insights versus `Reviews completed` in a review.
  - **For the accepted risk below (2026-12-04), pending confirmation:** the new `PeriodKpiView.history` and `CompetencyTrendRowView.selfValues` give one value per review. They hide with fewer than 3 people, like `values`, but with a team filter they allow the same comparison between filters that was already accepted for `reviewAverage`. Open `security` warning: with a team filter, completion per review gives exact counts (`src/insight/domain/services/aggregateReview.ts`); cross-check with the Definition before changing it.
- **(Superseded on 2026-12-05) Brand colors in charts ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), block 10; user, 2026-12-04):** the ADS tokens closest to the brand are still used (accents and `color.chart.*` orange, teal and purple), not the hex values of the brand page. Peer data in teal; amber only for the person and their self-review. The Projects and clients heatmap (D-15 bands in red, yellow, blue and green) and the theme colors change with point 6 (relative heatmap), not before. Primary button and links stay Jira blue (block 10), even if the brand page says Teal 700.
- **Relative Insights ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora), block 06; user, 2026-12-04):** the Projects and clients heatmap and the teams heatmap of general Insights are relative to the average: cell = group average − review (or period) average in that column, to one decimal. Bands: `Clearly lower` ≤ −0.5 · `Slightly lower` from −0.5 to −0.2 · `Similar or higher` > −0.2. In a review each person has a single rating, so "those same people on other projects" cannot be compared: the comparison is with the review average. `Possible context issue` only if the project's Overall is `Clearly lower`; it replaces the signal rule of D-13 and the heatmap bands of D-15. Charts with Recharts and ADS tokens. Draft empty state with the `fairview-empty-review.svg` illustration from block 06. Plan in `.claude/plans/insights-block6.md`.
  - **Provisional until confirmed** (the plan's doubts, with no source in Confluence): `LOW_EVIDENCE` is kept as in D-13; sentences `Peers rate {n} points higher than self-reviews` and `Peers rate the same as self-reviews` next to the block's one; `N users hidden: fewer than 3 peer answers` in the plural; a review counts as "with answers" if it has at least one submitted review; search texts, team map title and accessible texts proposed by the implementer; AI style only in the theme blocks; open/closed state of the containers in `localStorage` (per browser); per-column sorting in `Ratings by user` as the block asks, although the screen says *No rankings*, with alphabetical order by default; `Possible context issue` tooltip verbatim from the block even though the rule looks at the Overall.
  - **Confirmed by the user (2026-12-04):** in general Insights no minimum of data is required for a closed review to count; one submitted review is enough, even if the KPIs of a review with little data show as `—`. Per-column sorting in `Ratings by user` is kept. Deleting a Draft is not in a transaction: they are fixed statements, each with a `status = 'DRAFT'` guard; if it fails halfway, the review stays in Draft and retrying is enough.
  - **Accepted risk, to be reviewed later (user, 2026-12-04):** the reference average (`reviewAverage`) covers the whole of the viewer's scope without filters, and each cell shows value and difference. A manager with 4 people who filters a team of 3 could estimate the fourth's average by comparing with the reference. It is not a regression: it was already possible by comparing filters of 3 and of 4. Options if reviewed: require a minimum of people outside the group in the reference, or do not show the reference when the filter leaves out fewer than 3. Origin: `security` review of `getInsights.ts` and `aggregateAcrossReviews.ts`. Minor warning from the same review: `sqlSubmissionPresenceReader.ts` counts submissions of the whole review, not just of the viewer's scope (it only decides whether the review is included).
- **Propuestas de mejora 01, 04 and 05 ([Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora); user, 2026-12-05):**
  - **Admin group:** appears if the person has any administration entry, not just for HR admin: HR sees Insights, Performance reviews and Settings (if they are also a Jira administrator); a manager only Insights (D-04); a Jira administrator only Settings.
  - **Peer progress with fewer than 3:** in People of an Open or Closed review the progress (`1 of 1`) is not shown for someone with fewer than 3 peers; `—` and the few-peers notice appear instead. With the progress, HR, who saw the names in Draft (D-12), could deduce which specific peer had submitted (D-03).
  - **Closing on the last day:** closing on the same day as `windowCloses` (UTC) no longer counts as early closing or shows the notice.
  - **`Complete`:** shown when the self-review and all assigned peer reviews are submitted, with a minimum of 3 (also 4 of 4).
- **(Superseded on 2026-12-01 by the body of D-04) D-04:** manager permissions are implemented and tested only in the backend, with no screen.
- **Pending or failed summary:** the `Summary by Rovo` block is not shown, with no invented text.
- **Themes:** spinner without text while loading; if they fail, the block is hidden.
- **Summary retries:** up to 24 hours.
- **Own comment in the panel:** `Self: “…”`, provisional text.
- **Context signal:** the Definition assigns it to Rovo. The backend computes it with the D-13 rule and the agent communicates it in its action; the LLM does not decide.
- **People in Open/Closed:** the Definition also asks for the `Peers` column; D-12 (no names) is kept and `Self-review` is included.
- **Known deviations from the Definition:** up-to-date list (2026-12-08) in [PENDING.md](PENDING.md) §3. Pending: noting them in the Definition.
- **Invitations (D-01):** the Jira notification was tested in david-dev. It is delivered (204), but only tied to a work item and the text body sent did not appear in the email. The user decides not to send emails.

### Defect review of 2026-12-08 (proposals, pending confirmation)

- **personKey without a secret:** `sha256PersonKeyProvider` computes `sha256(reviewId:accountId)` without a secret, so anyone who knows an `accountId` can compute their `personKey`. It is proposed to accept it as a risk: the `personKey` only identifies the reviewee and always travels together with their name (`PersonRatingRowView`, `PersonAnswersView`, People in Draft, URL of the answers page); it never goes together with a peer answer, so it does not affect D-03. Changing it to an HMAC with a per-installation secret would force the `PersonKeyProvider` port to become asynchronous (seven points of use) and the secret to be stored in `app_config`, and would break already-copied links to answers pages.
- **`Next` and `Submit` blocked in the form:** they stay with `isDisabled`, without focus or `aria-describedby`, because the Definition asks for Next to look blocked with a rating of 1 or 5 without evidence. Since 2026-12-08 the evidence notice is announced when the rating is chosen (`EvidenceStatus.tsx`), so a screen reader user hears the reason. The alternative (`aria-disabled` with the button enabled and custom styling) departs from ADS.

### D-07 — Sample data inside the app (2026-12-08, option B)

**Source:** the Definition only says "it works with the seed data and can be shown in the demo"; it does not say who creates it or where. It clashes with "ratings are always from people" and with `DEMO.md` ("no answers are invented"), unless the data is marked as sample and kept separate from the real data.

**Decided by the user:**

- **Option B:** a *Sample data* section in `Settings` with `Add sample data` and `Remove sample data`. Reopens the 2026-12-01 note ("No initial-data screen"). Why: a jury or a customer who installs the app on their site, with other users, has to see Insights, answers, summary and themes without setting anything up. The video is still recorded on our site with real answers (option A, `DEMO.md`).
- **Real relationships:** a real team of the site, chosen by whoever loads the data. The peer assignment goes through the real algorithm with Teamwork Graph signals from the period (the limit of 3, fallback and readable reason are real).
- **Real evidence:** each sample answer carries real evidence of the reviewee in the period, with its URL, from the same source as `suggest-evidence`. **Jira work items only**, to avoid storing titles of restricted pages (D-10). Rating 1 or 5 only if the person has at least one piece of evidence; otherwise ratings from 2 to 4.
- **Made up, and marked as sample:** the ratings and the comments. Template comments that cite the real evidence (e.g. "Drove MC-64 Newsletter automation setup through to done"). They are **not** generated by the LLM: the AI does not write a peer's opinion.
- **Manager:** empty (D-04); HR can choose it later as in a normal review.
- **No synchronization:** a snapshot. Names and Rovo suggestions are already read live; dates are relative to the load day (period: the last 90 days). To refresh, `Remove` + `Add`.

**Design proposal, not implemented:**

- Two reviews: one `Closed` with sample answers (Insights, heatmap, calibration, summary generated on closing, My results) and one `Open` where whoever loads the data has their real tasks (form with Rovo evidence).
- `is_sample` column on `reviews`; the rest hangs off `review_id`. `Remove` deletes only that with `IN (...)`, without a query per row. `Add` always adds a new set (see answer 3).
- Isolated: `Sample` label in list and detail; kept out of general Insights, My reviews and other people's My results; no invitations; the agent excludes them or marks them. Review the `Review rules` texts (D-11) if what is shown changes.
- Permissions in the resolver, like the rest of `Settings`.

**User answers (2026-12-08):**

1. **Who loads it:** the Jira administrator, from the administration screen (`Settings`). Not HR admin. It is also of interest that they are created **on install**: to be checked, because the install event (`avi:forge:installed:app`) runs without a user and the Teamwork Graph queries for assignment and evidence run with the permissions of whoever makes them (`asUser`). If that is not possible, only the button remains.
2. **Site without a team of 4 or more people:** a notice on the administration screen. No fictitious people (option C discarded).
3. **`Add` with data already loaded:** adds a new set; it neither replaces nor blocks. `Remove` deletes all the sample data.
4. **Current data in `one-atlas-aklz`** (test reviews such as `Demo (simulated)` or `Test 2`): not taken into account or migrated; they are deleted on reinstalling the app before delivery.


**On install: no, button only.** All of Teamwork Graph and the evidence go through `asUser().requestTeamworkGraph`; `asApp()` does not have it in `@forge/api` 8.5.1, and the install event carries no user. Besides, the team is chosen by whoever loads it. Checked against the code and types of `@forge/api`, not against the Forge documentation.

**User answers to the plan's doubts (2026-12-08), cross-checked with the Definition:**

5. **Empty manager and no editing.** The Definition only allows editing in Draft ("OPEN: Nothing is editable") and sample reviews are born Open or Closed. Replaces "HR can choose it later": no manager sees the sample data.
6. **Team:** any real team of 4 or more people. If whoever loads it is not a member, they are added as a participant only in those sample reviews, without touching the real team. No team or group is created: Teamwork Graph is read-only, the Teams API requires an organization key and a Jira group requires being a site administrator, would not be deleted by `Remove` and participants come from teams (D-06).
7. **Rovo:** the per-person summary and the themes of the sample Closed review are generated, as in a real review (they are marked `Sample`). ~~The Rovo agent excludes sample reviews.~~ **Revised (user decision, 2026-12-17):** the agent's `get-review-themes` and `get-person-summary` read sample reviews with the same rule as the UI (HR admin: real and sample; anyone else: real only, as `listReviewsManagedBy` and general Insights), in `src/rovo/resolvers/listVisibleReviews.ts`. Why: with only sample data on a site the agent answered that there was no data while Insights showed it. `suggest-evidence` keeps working only on the Open sample of whoever loaded it. `Review rules` (D-11) reviewed: no change.
8. **Window of the sample Open review:** `windowOpens` = load day, `windowCloses` = +30 days. After that it closes by itself, as the Definition says.
9. **Anonymity in the sample Open review:** accepted. Only whoever loads it actually answers, so the `x of 3` reveals that that person wrote it. Ratings stay hidden without 3 of 3 and are sample data of whoever loaded them.
10. **`Sample` label** everywhere a sample review appears: list, detail, My reviews card, My results row and a person's answers page.
11. **Access of whoever loads it:** no new permission rule. The HR admin selector becomes multiple, with a fixed option "Jira administrators" checked by default (see the D-06 note of 2026-12-08). With that, the Jira administrator is HR admin unless unchecked.
12. **Texts:** I write a draft in the plan (names of the two reviews, notice without a 4+ team, team selector, `Remove` confirmation, success and error messages, comment templates per rating band). The user reviews it before the UI is implemented; the backend can move ahead.

- **`Add` with sample data already loaded (user, 2026-12-16):** it does not replace the existing set; each `Add` loads a new one. Repeated periods are then numbered in Insights (`Q4 '26 (1)`, `Q4 '26 (2)`). To demo a single set, remove the sample data first.

13. **Screen (2026-12-08, after seeing it in `david-dev`):** `Settings` gets two ADS tabs, `HR admins` and `Sample data`. In `Sample data` the team is chosen with the same selector as the wizard's People step (`Search teams` search and a grid of cards with avatar, description and size), with single-team selection. Replaces the `Team` dropdown.

14. **More sample reviews (2026-12-08, after testing in `one-atlas-odqd`):** with a single Closed review general Insights is not visible ("Insights across reviews appear after your second closed review"). `Add` creates **4 Closed reviews + 1 Open**: four consecutive 90-day periods going back from the load day (each with its real Jira evidence from that period) and the current Open one. Sample reviews **do count in general Insights**, alongside real ones and with the `Sample` label; replaces "kept out of general Insights" from the design proposal. Cross-check with the Definition: general Insights is a "comparison across closed reviews, with a range selector (last 3 reviews or last 2 years)"; it says nothing about sample data. Known risk: while sample data exists, the averages and trends of general Insights include it; it is removed with `Remove`. Pending: measure the time of `Add` (25 s resolver limit).

    **User answers to the plan (2026-12-08):**
    - **Names:** the Closed ones carry the period's month range, `Sample – <team> – Sep–Dec 2026` (with the year at each end if the period crosses a year: `Nov 2025–Feb 2026`). The Open one stays as `Sample – <team> – In progress`. Replaces `Last quarter`.
    - **Approved texts:** description of `Sample data`: "Load five example reviews built from a real team and its Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone." After `Add`, this is appended: "Summaries are generated in the background and can take a few minutes."
    - **The sample Open review never enters general Insights**, even if it closes by itself after 30 days: only the 4 born Closed count.
    - **Old periods without evidence:** accepted (ratings from 2 to 4 and 0% evidence); no evidence is invented. Provisional cap `SAMPLE_MAX_PEOPLE = 12` until measured.
    - `Review rules` (D-11): reviewed, no changes; no statement becomes false.

    **Decided by me:** general Insights loads the reviews with one `IN (...)` query instead of one per review (the Forge SQL rule of `CLAUDE.md`), not with batches of `Promise.all`; the cross-period themes cache is not cleared on `Remove` (its key does not carry `review_id` and clearing it would delete that of the real reviews); in chart axes and legends the sample marker is the `Sample –` prefix of the name and the `Lozenge` goes in the per-period evidence table.

15. **Showier sample data (2026-12-08, after seeing it in `one-atlas-odqd`):** with DEISER only the last period had evidence (48%) and the earlier ones 0%; ratings rise the same for everyone.
    - **Evidence per period, from Teamwork Graph only:** requested separately for each period (today a single read of the whole year, cut to 100 with a `list truncated` warning) and other Jira relationships from the graph are added (work items created or commented on by the person, besides the ones they worked on). They remain Jira work items only (the "Real evidence" point). No JQL or invented evidence: if a period ends up empty, it is 0%.
    - **Period label in general Insights, for all reviews:** quarter of the period's end, like the v2 wireframe (`Q4 2026`, `↑ 0.1 vs Q3`, `Q2 → Q4`), with the full name in the tooltip. ~~Decided by me: if two displayed reviews fall in the same quarter, those two use the month range (`Oct–Nov 2026`) to avoid repeating a label.~~ **Revised (user, 2026-12-16):** every label is a quarter, never a month range, so the charts never mix formats; reviews that fall in the same quarter are numbered in order (`Q4 '26 (1)`, `Q4 '26 (2)`). The captions under the KPI mini bars wrap instead of overlapping.
    - **Sample marker in general Insights:** a notice in the header when any displayed review is a sample, approved text "Includes sample data. Remove it in Settings.". Replaces the `Sample` label on axes and legends (point 10).
    - **Per-person stories**, distributed randomly on each `Add` (each load is different) and with template comments that follow them so that Rovo's themes rise or fall: recovers after a dip; inflated self-review that gradually closes; stable and strong; gets worse on a specific project; recently joined (only in the recent periods); undervalues themselves (negative gap that closes); peers disagree (scattered ratings, the extreme with evidence); and, at team level, a dip of a whole team in one period that recovers later. Ratings remain made up and marked as sample; 1 or 5 only with evidence; the AI does not score.
    - **Up to 3 teams** per `Add` (each with 4 or more people), multiple selection in the same card selector; 4 Closed + 1 Open are kept. Total cap on people after measuring the `Add` time (25 s limit). Replaces "a single team" in points 6 and 13.

    **User answers to the plan (section 14 of the plan, 2026-12-08):**
    - **Evidence:** the graph queries we use do not filter by date. One full read per person is accepted, without the cut at 100, distributed by period with its own quota; beforehand it is checked whether the graph accepts a date filter and, if it does, it is used. If `Add` keeps growing in time, it moves to asynchronous work so as not to be tight against the 25 s. Note: graph reads go with `asUser` and a Forge queue carries no user; the asynchronous part would be the writing and the summaries, or splitting `Add` into several calls from the frontend.
    - **General Insights notice:** "Includes sample data. A Jira admin can remove it in Settings." (an HR admin who is not a Jira administrator does not see `Settings`). Replaces the previously approved text.
    - **Names of the sample reviews:** `Sample – Q4 2026` (quarter of the period's end, the same label as general Insights) and `Sample – In progress`, with one or several teams. Replaces `Sample – <team> – Sep–Dec 2026` from point 14. Decided by me: if two sample periods fall in the same quarter (the 91-day step allows it depending on the load day), the same collision rule as in general Insights applies (numbered quarter since 2026-12-16).
    - **Description of `Sample data`:** "Load five example reviews built from up to three real teams and their Jira work: four closed reviews, one for each of the last four quarters, and one open review you can answer. Ratings and comments are made up and marked as Sample. Sample reviews also count in Insights across reviews, together with real ones, until you remove them. Nothing is sent to anyone."
    - **Approved selector texts:** "Choose up to 3 teams with 4 or more people each. Sample data uses at most 12 people in total. If you are not in a team you choose, you are added to the sample reviews so you can try the review form."; "{k} of 3 teams selected"; error "Each team needs at least 4 different people. Some people belong to more than one of the teams you chose."
    - **v2 wireframe in general Insights:** the quarters are shown under the mini charts and the context line becomes "{periods}. Only closed reviews with answers are included. Groups under 3 people are hidden. No rankings." (e.g. "Q2, Q3 and Q4 2026.").
    - **Story template comments:** the user reviews them by looking at the data in `david-dev`.
    - **Risk accepted by the user:** the titles of the sample data's work items are read with the permissions of whoever loads them (`asUser`); another HR admin who opens those answers may see titles of work items they have no access to in Jira. This is test data loaded by a Jira administrator.
    - Decided by me after the review: a work item that only appears in the person's work feed (watched, mentioned) counts only through their own comments, not through its creation or resolution date.
    - **Real dates from Jira (user decision, 2026-12-10):** in `one-atlas-aklz` Teamwork Graph returned `createdAt` values of November–December 2026 for work items that Jira created in 2025 (e.g. `CX-1`, 2025-05-20): it looks like the graph's indexing date, not Jira's. With the graph alone everything falls in the last period. The graph is kept to know **which** work items belong to each person and their real **dates** are read in Jira (`created`, `resolutiondate` and the dates of the person's comments) by REST API, in batch, from the keys the graph gave; no JQL to discover work and no new scopes (`read:jira-work` is already there). Replaces "Teamwork Graph only" of point 15 for the dates.
    - **People only (user decision, 2026-12-10):** accounts that are not people (apps, bots such as `config-fy26-bot`) do not enter the sample data or count toward the size of the teams in the selector.
    - **JQL for the sample evidence (user decision, 2026-12-10, replaces "Teamwork Graph only" and "no JQL"):** tested in `one-atlas-aklz`, the graph does not include old work in its lists (e.g. `ITS-6264`, created 2026-03-10, by an AWS Support member), so Q1–Q3 always came out at 0%. The sample evidence is searched with a batch JQL search for all people (`assignee in (…) OR reporter in (…)`, updated in the year of the periods), with real Jira dates (`created`, `resolutiondate`, own comments). The graph is no longer used for this evidence. No new scopes; only what the person loading it can see (`asUser`). Decided by me: up to 25 people per search, 600 work items in total and 60 per person; work items where the person only commented are left out. Verified in `one-atlas-aklz` with AWS Support (2026-12-10): Q1 18%, Q2 and Q3 0% and Q4 75%, which matches the team's real activity in Jira (no work item created or resolved in Q2 or Q3); `Add` 5.2 s.
    - **Bot-type accounts (user decision, 2026-12-10):** accounts such as `config-fy26-bot` are normal accounts for Jira (`accountType: atlassian`) and are not excluded; if they are in a team, they enter as people. Decided by me: the `accountType` filter is kept for real apps and customers (already reviewed, it does not get in the way).
    - **Comment bodies:** reading Jira comments brings the text, but only author and date are used; it is neither stored nor logged (`security` warning).
    - Decided by the `architect` and accepted: the recently joined person only in teams of 5 or more (each person keeps 3 peers); in the old periods there is one person fewer.
    - **People in several teams (user decision, 2026-12-10):** in a large company it is normal to be in several teams (country, customer, product, area). Replaces the minimum of "4 distinct people per team" and its error "Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.". Now 4 distinct people across all the chosen teams is enough. Each person still counts in a single team per review (the Definition's `Participant` model, with one `teamId`), with the fixed rule below. If a team is left with fewer than 4, the peer repair looks first in the team and then in the whole review. A small team only hides its aggregates (minimum 3, D-15). It is not accepted that a person counts in several teams of the same review: with overlapping groups, subtracting aggregates could isolate ratings (D-03) and their ratings would count twice.
    - **Each person's team in real reviews (user decision, 2026-12-10):** the same rule as in the sample data is used. Whoever is in a single one of the chosen teams goes to that one. Shared people, in `accountId` order, go to the chosen team with the fewest people at that moment; on a tie, to the first chosen. Before, they ended up in the last team the API returned: it was arbitrary and could change when saving again. `Review rules` (D-11) reviewed: no change.

Decided by me, no functional change: sample evidence with `suggested_by_rovo = false`; if a person's evidence fails, their ratings stay between 2 and 4; new entity `src/sample/`; the cap on people per set is fixed after measuring in `david-dev`.

**Next step:** draft of the texts; then `domain-impl` and `ui-impl` according to section 9 of the plan.

### App background (2026-12-08, user decision)

The whole app uses a white background (`elevation.surface`), like Jira, instead of the gray `elevation.surface.sunken` it has had since FV-0. Cards keep their border.

### Common visual system (2026-12-10, user decision)

After the UI review of 2026-12-10 and the mockup [Fairview — visual proposal](https://claude.ai/artifact/VQ18LmFM9makXff2ARRZk4), the user accepted the six proposals (P-1 to P-6):

- **P-1 — Rovo without violet containers.** Replaces the part of "Rovo containers use ADS's AI tokens" (2026-12-05). Rovo blocks go on a white background with a neutral border, like any card; violet remains only in the Rovo icon, in the `Suggested by Rovo` label and in chart elements. The `Generated by Rovo · may contain mistakes` footer is kept.
- **P-2 — Questions step of the wizard.** The question list comes first. Rovo moves to a side column that opens with `Suggest questions`: editable brief, suggestions in rows with `Add`, change chips and a free field, with no chat thread. Row actions: `Edit` and a `…` menu (Move up, Move down, Remove). The D-21 behavior does not change.
  - Implemented (2026-12-10) with these differences, so as not to invent UI texts: the button that opens the column is called "Draft questions with Rovo" (the title the panel already had), not `Suggest questions`; suggestions keep their checkbox and the "Add N to questions" / "Replace current questions" button instead of an `Add` per row; there are no change chips (their texts would be new): only the "Ask for changes" field remains. After generating, the brief is shown as text, without bubbles. Closing the column did not clear the suggestions or the counter of 5 changes (replaced on 2026-12-12, "Improvements v2", P-2). If the chips are wanted, their texts need approval.
- **P-3 — KPIs at zero in People of a Draft**, as the Definition asks (*"4 KPIs at zero"*).
- **P-4 — Few-peers notice in Draft.** Kept, but as a small icon with a tooltip in the row, not as a message. Deviation from "No alerts" noted in [`PENDING.md`](PENDING.md) §3.
- **P-5 — ADS `DatePicker`** in the wizard, instead of native date fields.
- **P-6 — Common styles across the app, in phases**: one `PageHeader`, one `KpiTile`, `h2 small` section titles, 14 px body text and `small` only for metadata, `Lozenge` only for status, rounded `Tag` for people, one card level, real links for navigation and loading skeletons.

### Improvements v2 (2026-12-12, user decision)

The page [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) (Elena Bastida, 2026-12-11) and its Figma frames **take priority** over the "Common visual system" and over Propuestas de mejora (v1) in what they cover. Effect on P-1 to P-6:

- **P-1 — replaced.** Rovo blocks go back to the ADS AI style **across the whole app**: the form's evidence column with `color.background.discovery` and `color.border.discovery` (evidence cards in `elevation.surface`), the questions modal with an AI-style skeleton, and the themes and summaries of Insights as Propuestas de mejora 06 asked (*"the Rovo block with the ADS AI style"*). Consistent with "Brand identity and logo": violet is only for Rovo.
- **P-2 — replaced in form.** The "Draft questions with Rovo" flow goes from a side column to a large ADS `Modal`: brief, skeleton and review of suggestions inside the modal; step 3 does not change until confirmed; closing or canceling discards the suggestions. The question list first, the `Edit` + `…` actions and the D-21 behavior are kept.
  - Implemented (S3, 2026-12-12). Closing, canceling or `Escape` discards everything, including **the counter of 5 changes, which starts from zero** on reopening: keeping it limited nothing, because it is possible to generate again. Clicking outside the modal does not close it, so as not to lose the suggestions by accident. Adding or replacing closes the modal; the "N questions added" notice appears under the list. The replace confirmation is a second view of the same modal. The error text is still `Try again, or edit the questions below yourself.`, although in the modal the questions are no longer "below": **pending** an approved text.
- **P-3 — replaced.** No KPIs in People of a Draft: only the line `N users · N peer reviews` (Improvements v2 §06 and Propuestas de mejora 05). It contradicts the Definition (*"4 KPIs at zero"*): deviation noted in [`PENDING.md`](PENDING.md) §3.
- **P-4 — kept**, with the icon vertically centered with the tags.
- **P-5 — kept**, with fixed width (about 200 px) and the dates in pairs.
- **P-6 — kept**, except for the surfaces rule (see below). It fits with v2: wizard actions in the page header and header-based ordering with `DynamicTable`.
- **Sortable table (S4, 2026-12-13): `@atlaskit/dynamic-table`**, pinned at `19.3.9` (later ones require `@atlaskit/primitives` 23 and the app uses 22). Debuted in "Ratings by user"; the reviews list follows (S6). The order is computed by the hook (rows without a value at the end) and each cell carries its position as `key`, so that the table does not reorder on its own. `defaultSortKey`/`defaultSortOrder` must be passed in addition to `sortKey`/`sortOrder`, or the arrow does not appear on load. The bundle goes from 1,804 kB to 1,859 kB (gzip 504 → 518 kB). Unsorted tables stay on `DataTable`.
- **Exception to v2 §02 (background):** the user keeps the **white background**, although v2 asks for `elevation.surface.sunken`. The app paints no background of its own (`transparent` in `app/App.tsx`): the white of the Jira page shows. Containers **keep their border**, because on white without a border they cannot be told apart (the Settings Figma already has it). Pending: discuss it with Elena.
- **Details that are only in the Figma** (improvement frames versus the current images in the row above):
  - Breadcrumbs: only the parent page, with its menu name (`Performance reviews`, `Pending reviews`).
  - Questions step: `Cancel` · `Back` · `Save review` in the header (`Back` in steps 2 and 3 is requested by the text of Improvements v2 §04: *"Steps 2 and 3 add a **Back** button (default appearance)"*; the frames do not draw it and the text governs. Later steps already visited look like past ones); `Draft questions with Rovo` with the sparkle icon and `Add question` with `+`.
  - Selected team card: blue background and border.
  - Evidence with a richer label (`Jira work item · LPLT-11 · Done Nov 28`).
  - Settings does not change.
- **Form (v2 §07):** no `Save` button, because the form saves by itself; the Figma screenshot still shows it and the text governs.
  - **Autosave error (S9 close, 2026-12-14):** `Couldn't save your changes. Check your connection and try again.` appears only when the call gets no response. If the backend rejects the save (comment over 4000 characters, closed review, review already submitted, invalid link) its reason is shown, as before v2: with the connection text there was no way to know why one could not advance.

### Wizard default dates (2026-12-13, user decision)

The Definition fixes none. `Period under review` proposes the **last full calendar quarter** and `Review window`, **from today for 14 days** (the duration the template already had). Before they were fixed (January–March 2027): a future period leaves the assignment without signals and all peers come out as `Same team`. Computed in `src/shared/defaultReviewDates.ts`; it is only the form's initial value, and when editing a Draft its dates are respected.

### Improvements v3 and meeting (2026-12-14, user decision)

The page [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3) (Leo Díaz, 2026-12-14; screenshots attached to the page) and the meeting of the same day **take priority** over v3 (Improvements v2) in what they cover. Plan: [`improvements-v3.plan.md`](../.claude/plans/improvements-v3.plan.md).

- **00** (Leo's answers in the page comments): `Average peer rating` is replaced by `Team vs company average` and `Ratings with evidence` moves to the left. "Your average" is your team's (the manager's scope, or the filtered team); HR admin without a filter has no team of their own and sees only `Company average` (user decision, 2026-12-14). One bar per review and series, with the 1–5 scale; the −100 to 100 screenshot is taken as inspiration (it will be shown to Leo).
- **02:** the `Ratings with evidence by review` chart is removed; the KPI card remains (Leo: "The small one").
- **04:** `Ratings by user` at the end, sorted by gap from largest to smallest, with `Rates themselves well above peers` when the gap is greater than +1 (Leo: only when the person rates themselves above). "No rankings." is removed from the Insights header of a review. The `View answers` pager stays in alphabetical order. **Notice text and header change: proposed, not confirmed.**
  - Sorting by gap replaces the alphabetical default (earlier decision of 2026-12-04). **Pending confirmation:** the [Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n), "02 MVP scope", leaves out "Named rankings of people", and a list of people sorted by gap can be read as a ranking.
- **05:** `AVG` next to the value in the gap KPIs; not on a person's page, because it is not an average.
- **01:** `Themes over time` becomes `Recommended focus areas`; only the title changes.
- **03:** `Teams over time` becomes `Teams vs. Company Average`. The reference is the peer average of the **whole company** in each review, for all roles (replaces the scope of R7). Guard: if there are 1 or 2 eligible people outside the viewer's scope, there is no reference, because their average could be deduced (D-15).
- **06:** Jira calls "Space" what it used to call "Project": all the UI texts change (`Spaces and clients`, at Leo's request, although D-13 says there is no "client"). Internal names do not change.
- `Review rules` (D-11): "Team and project figures…" becomes "Team and space figures…". The company average that a manager sees in `Teams vs. Company Average` has no sentence in the accordion (adding it would be a new, unapproved text).
- **07:** `Peer rating distribution` is removed. The hidden-users notice, which lived in that card, moves to the header message.
- **Rovo:** the modal and its button are called `Suggest questions with Rovo` and `Ask for changes` goes above the suggestions. The Rovo icon is ADS's `ai-sparkle`. The 4-color border (`color.rovo.border.*`) is used **only while Rovo is generating** ([Rovo UI guide](https://atlassian.design/rovo-ui/generative-border)).
- **Periods:** `Q2 '26` on axes and headers, `Q2 2026` in tooltips and texts; a one-year review, `2025` and `Year 2025`. The range on the KPI cards says `Last 3 reviews · Q2 '26 → Q4 '26` (reviewed when seen).
- **Company figure on every KPI bar (user, 2026-12-15; Improvements v3 does not cover it):** the KPI cards go `Company average`, `Ratings with evidence`, `Completion`, `Self vs peers gap`. Each bar carries its review's period as a caption and a dot with the company figure of the same review (`PeriodKpiView.companyHistory`; the team card's dot is the company average). The backend works out company evidence %, completion and gap over every eligible person of the review, with a D-15 guard per figure: each is null in a review where 1 or 2 people outside the viewer's scope contribute to it (eligible people for the average and evidence; eligible people with a self-review for the gap; people with assignments for completion). The viewer does not count, so a manager may see some company dots and not others in the same review. The `Company average` card has no dot when there is no team to compare; the other three keep it (for an HR admin without a team filter it sits on top of each bar, since the bars are then the company). The header of each column of `Teams vs. Company Average` shows `Company x.x` under the period. `Review rules` (D-11): no new sentence, as for the company average above. The single-review Insights still lists `Ratings with evidence` first; left as it was.
- **Sample data (replaces the calendar and limits in D-07):** 7 rolling quarters and 1 annual review of the previous year; up to 5 teams and 20 people. The first team has the annual one and the 4 of this year; the rest, 3 quarters of the previous year and the 4 of this one. If the first does not reach 4 people, the annual one goes to the smallest team that does (or, if none does, the largest ones together) and that team does not enter the previous year's quarters; if the others do not add up to 4, those quarters are not created. In each review, each question has at least one answer with evidence, ramping from 40–50% (the oldest) to 80–90% (the latest).
  > **Revised (2026-12-15, user decision):** `Add` no longer creates the annual review (`Sample – Year 2025`). A set has the 7 rolling quarters only: each with every chosen team, also with one team (the older quarters left out the first team only because it had the annual review). Everything else above still holds.
  > **Revised (2026-12-15, user report "the heat map can't show empty quarters"):** in sample data only, after `assignMembersToTeams` (the rule of real reviews, unchanged), `balanceSampleTeams` places people who are in several chosen teams so that every kept team has at least 3 people, the minimum Insights shows (D-15): it tries every subset of the chosen teams and keeps the one with the most teams, then the most people. A chosen team that cannot reach 3 is left out of the set, and the success message names it. The threshold of 3 is not lowered.
- **Exception to rule 8 of `AGENTS.md`, only in sample data:** since the site has no old work items, a sample review may carry as evidence work items from outside its period. Real reviews do not change.

## Additional context

The open comment on the Definition (2026-11-25) asks to validate with Elena Bastida and Leo Díaz whether anything in the scope is missing or superfluous. Treat it as an invitation to confirm, not as a decision already taken.

## How to document a TODO

```ts
// TODO(D-04): manager source undefined; do not invent. See docs/DECISIONS.md.
```

In the slice report, always include a line `Pending decisions: D-xx, ...` or `Pending decisions: none`.
