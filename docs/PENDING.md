# What is left to complete — review of 2026-12-08

Review of the `feat/fairview-mvp` branch at `32d3baf`, checked against:

- The [Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) (live doc, version of 2026-12-04) and its comments.
- [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (improvement proposals; live doc, version of 2026-12-05), blocks 01–10.
- The code, with searches for the texts and rules of each block, plus `npm run validate` and `forge lint`.

It replaces the review of 2026-12-02. What that review took as done and has not changed is not repeated here; it is in [SLICES.md](SLICES.md).

Overall status:

- All the screens of the Definition are in place, including the NICE TO HAVE ones, along with blocks 01–10 of Propuestas de mejora.
- `npm run validate` passes with 84 suites and 756 tests. `forge lint` gives no warnings.
- What remains is mostly **delivery**, **verifying on the site**, **a new anonymity question** and **recording the deviations in Confluence**.

Legend: 🔴 blocks delivery or the demo · 🟠 important · 🟡 minor.

---

## 1. Contest submission (Dec 22, 12:00 PST)

| | Pending | Detail |
| --- | --- | --- |
| 🟠 | **Seed data** (D-07) | Done as sample data inside the app (`Settings` → `Add sample data`; 4 Closed + 1 Open; `Add` takes 8–9 s). Creating it automatically **on install** is wanted but blocked, see §7. |
| ✅ | **Persisted teams query on another site** (D-06) | Checked 2026-12-15 on `david-deiser-market` (clean site, production): New review → People lists its only team, `Prueba` (1 person). The persisted query is registered per app, not per site, so it works there. |
| ✅ | **HR admin on a clean installation** (D-06) | Checked 2026-12-15 on `david-deiser-market` through the install link: the Jira administrator gets the Admin menu (Insights, Performance reviews, Settings). |
| ✅ | **Install link** | Published in `README.md` (2026-12-16). Tested 2026-12-15 on `david-deiser-market` (production, version 2): the first Jira install failed, the second worked, and the app loads. Latest version deployed to `production` (2.2.0, 2026-12-16, `49a547e`). Clear message when Jira does not answer, done 2026-12-16 (copy approved by the user): `getCurrentUser` returns `JIRA_UNAVAILABLE` and the app shows a warning `Fairview can't reach Jira` · `Fairview needs to be installed in Jira on this site. Ask a site admin to install it in Jira, then try again.` with `Try again`; the log keeps only the HTTP status (`JIRA_HTTP_<status>` or `JIRA_REQUEST_FAILED`). Not seen on screen: it needs a site where the app is not installed in Jira. |
| 🔴 | **Video < 5 min** | Recorded ([YouTube](https://www.youtube.com/watch?v=pEg0Sl2pclU)) but still private: set it to public or unlisted before the deadline, or judges cannot open the README link. |

## 2. Anonymity of assigned peers

Resolved by the user (2026-12-15) after the thread on image 03 (Elena, 2026-12-04). The outcome is not written here; D-12 and the `Review rules` texts (D-11) are unchanged unless `DECISIONS.md` says otherwise.


## 3. Deviations from the Definition

Resolved by the user (2026-12-15): treated as recorded. Kept here as the list of where the app departs from the Definition:

| Definition | Implemented | Decision |
| --- | --- | --- |
| 04 Dates and 06 Draft: "invitations are sent on launch" | No invitations; the tasks appear in `Pending reviews` with their count in the menu | D-01 |
| 03 Roles: manager = "each person's manager field" | HR picks it by hand in People of a Draft; it can be removed and is never a peer of that person | D-04 |
| 03 Roles: HR admin = configured group | `Settings` screen, only for Jira administrators; by default, whoever has `ADMINISTER` | D-06 |
| 06 A person's answers: comments "with clickable evidence" | For peers, only how many answers carry evidence: a specific link could give the author away | D-03, D-19 |
| 06 Insights: heatmap "by project or client" | Jira project only; the section is called `Projects and clients` | D-13 |
| 06 Insights: reviewer calibration | Only participation by the reviewer's team and only in Closed (already noted in the Definition) | D-14 |
| 06 Detail: `Share` button in the header | Removed; `Delete` for Draft in its place | Proposals 03 |
| 05 Navigation: Insights · Reviews · Me > My reviews | `Pending reviews` and `My results` at the top, and the Admin group (`Insights`, `Performance reviews`, `Settings`) | Proposals 01 |
| 06 My results: Summary by Rovo | Without `Context`, which comes from peers' ratings | D-19 |
| 08 Architecture: full-page app | `global:ui` with native menu | D-20 |
| 06 Draft, People: "No alerts" | Small icon with tooltip on rows with fewer than 3 peers (`Only N peers. Peer results will stay hidden.`) | Common visual system, P-4 |
| 06 Draft, People: "4 KPIs at zero" | No KPIs; only the `N users · N peer reviews` line | Improvements v2 §06 |

Proposal: add an "Implementation decisions" section at the end of the Definition with one line for each.

## 4. Unfinished improvement proposals

| | Block | Missing |
| --- | --- | --- |
| 🟡 | 01 | The pending count appears as `Pending reviews (N)` in the text of Jira's native menu, not with an ADS *Badge*. Not confirmed on screen. |
| 🟡 | 10 | "The logo works as the legend of all charts": today the logo and legends use the same colors, but the logo is not drawn. The name *fairview* in Outfit SemiBold lowercase is not used; the title is drawn by Jira from the manifest. To be confirmed with the user. |
| 🟡 | v2 images | Not in the page text, and the backend does not send their data: a reading sentence in the KPIs of Insights across reviews, `Biggest gap in…`, the change in each competency's header (`3.0 ↑ 0.1`), the `Hidden · 2 of 3` pill, and a counter next to `Ratings by user`. The real photo in `Ratings by user` is done (2026-12-16): the Insights view carries `avatarUrl` of each reviewed person. The mentions of each theme per period will not be done (D-03, D-18). |
| 🟡 | 06 | Chart tooltips only open with the mouse. With keyboard and screen reader, the values remain in the text and in the accessible table. |

### Improvements v2 not yet done (2026-12-12)

Page [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2), its Figma frames, decisions in [`DECISIONS.md`](DECISIONS.md) ("Improvements v2"). Agreed work order: 07 → 04/05 → 06 → 03 → 01.

| | Block | Missing |
| --- | --- | --- |
| ⚪ | 02 | Gray background and containers without a border: **will not be done** (user decision: white background, cards with a border). Raise it with Elena. |
| 🟡 | 07 | Done (S1), except for what the DTO does not carry: status, date and duration in each evidence label (`Done Nov 28`, `6 min · Nov 14`); the `Jira comment` type and its icon (a comment arrives as `Jira work item`). `Loom video` is now its own evidence type `LOOM` (2026-12-15) and also stays recognized by the domain of a pasted link; the evidence label now has a `detail` line for Loom videos (`1 min · Dec 10`), still absent for the other types. If the backend rejects the save, its reason is shown instead of `Check your connection…`. The type logos are `xxsmall` (the plan asked for `xsmall`). |
| 🟡 | 04 | Done: wizard (S2) and Rovo in a large `Modal` that discards on close (S3). The text of the Rovo error inside the modal still needs approval (`…edit the questions below yourself`). |
| 🟡 | 01 | Done (S8): empty states with the texts from the v2 §01 table, in `AppEmptyState`. Illustrations in place (2026-12-16): each view uses its own SVG from `static/frontend/src/assets` (`fairview-empty-<view>.svg`), and team search uses `fairview-empty-reviews-people.svg`. `No reviews match your filters` is not in the §01 table and keeps no illustration. With no reviews, `New performance review` appears only in the empty state; `View performance reviews` is seen only by HR admin. The no-data views were checked by forcing the condition locally, not with an empty database. |
| 🟡 | Breadcrumbs | The v2 rule is "only the parent page". Two screens remain to be decided: a person's answers (`Performance reviews` or `Insights` > review > `Answers`, with D-19) and my team's review as seen by the manager (`Insights` > review, text approved in D-04). |
| 🟡 | 01 and 04 | From the closing review: `Trends need more than one review` also appears when the filter leaves fewer than 2 closed reviews; the wizard's `N questions added` notice is not updated if questions are added or deleted afterwards. |

Draft comment for Elena about v2 §02 (**not published**):

> Elena, in §02 we kept Jira's white background instead of `elevation.surface.sunken`, and the containers keep their border so they stand out on white. The rest of v2 is applied on that basis. Does that work for you?

### Rovo questions across projects and teams (raised 2026-12-17, not designed)

The user wants the agent to answer questions such as "which projects are causing the most problems?" or "what are my team's strengths and weaknesses?", useful for a project manager with several projects or HR looking by project or team. Today `get-review-themes` works on one review and only lists projects with a signal, and `get-person-summary` works person by person; no action aggregates by team or across reviews. In progress as FV-11 (D-22), design in `.claude/plans/rovo-projects-teams.design.md`. Open: a Project Manager role, `TODO(D-22)`.

### Parked: evidence from the whole Teamwork Graph (2026-12-12)

The user leaves this for later. Goal: evidence related to each question, searched through the graph with all its relationships. This is what sets the app apart.

- **Update 2026-12-15: resolved by the evidence search and Loom design** (see `DECISIONS.md`, "Evidence from the whole Teamwork Graph"). Loom videos, the search box, the type filters and the 15-minute collection cache are in the code; what remains is the visual check in `david-dev` (needs a deploy and the user's OK), the approval of the new `Review rules` sentence and the decision on the draft-the-comment button. The text below is kept as history.
- **Done:** queries tested on david-dev (§5); Loom and meetings scopes in the manifest, deployed and installed in Jira and Confluence on `one-atlas-aklz` (version 13). There is still no Loom query in the code.
- **Before continuing, data on `one-atlas-aklz`** from someone who is in a review, within their period: a Loom video (and a recorded meeting), a goal, a resolved issue with a due date and a comment, a Confluence page and, if there is Bitbucket, a PR.
- **Then:** repeat the graph test (Loom, meetings, goals, PRs, relationships, `resolvedAt`, `dueAt`, description) and bring the design before touching code: a single collection per reviewer, person and period; per-question selection with Rovo, which can say that nothing fits; relationships only for the candidates.
- **Decide then:** where to store the collection, the evidence type for Loom, new texts and `Review rules` (D-11).

## 5. Defects

### Open defects

| | Defect | Proposal |
| --- | --- | --- |
| 🟠 | **The demo cannot use the default period on `one-atlas-aklz`:** the wizard proposes the last full quarter (today, July–September 2026) and no assigned issue was created in those months, so it would show `Same team`. | In the video, set Oct 1 to Dec 31, 2026 by hand. From Jan 1, 2027 that is the default period. |
| 🟠 | **`Save review` takes close to the resolver limit:** about 20 s with 3 teams (7 people) and a past period, with the tunnel (2026-12-13; one measurement). The limit is 25 s. | Measure deployed and with a team of 10 or more before the video. |
| 🟡 | **`personKey` can be computed from outside:** `sha256(reviewId:accountId)`, with no secret. | Proposed as an accepted risk, pending confirmation (see [DECISIONS.md](DECISIONS.md), "personKey without a secret"). It always travels together with the reviewee's name, never with a peer answer, so inverting it reveals nothing the screen does not already show. An HMAC would force the `PersonKeyProvider` port to become asynchronous in seven places and a secret to be stored. |
| 🟡 | **Disabled `Next` and `Submit`** in the form (`FormActions.tsx`) receive no focus and do not say why. | `isDisabled` is kept, because the Definition asks that "Next is blocked" and it must look blocked. With the evidence notice already announced, a screen reader user hears the reason when choosing the rating. Pending confirmation (see [DECISIONS.md](DECISIONS.md)). |
| 🟡 | **The wizard lets you advance with an empty name.** `Next` goes from Details to People without a warning; the error only comes on `Save review`. | Validate each step on `Next`, with the error next to the field. The Definition is met in the backend; this is UX. The wizard's errors are not associated with their field either: the backend does not say which field fails. |
| 🟡 | **Calibration missing without explanation:** with teams of fewer than 3 reviewers it is suppressed entirely, and HR cannot tell "there is none" from "it is hidden". | Show the block with the hidden-data text. Needs a new approved text. |
| 🟡 | **`setManager` does not validate account type or status, or length.** | Same filter as `jiraUserSearch.ts`. |
| 🟡 | **Question suggestions discarded entirely** (`no usable suggestions`): seen once in about 33 calls (2026-12-12), with the full response. Not reproduced in 18 more; cause unknown. | Log in the backend how many each filter rule discards (counts only, no text) and, if it returns, adjust the rule. |
| ✅ | **Evidence: Teamwork Graph cuts off on rate limit** (`RATE_LIMIT_EXCEEDED`, 2026-12-12). | Done in `5e20bcf` (2026-12-15): the sources are read once per reviewer, reviewee and period and kept in the `evidence_collection` SQL table for 15 minutes (2 when a source failed); `suggestEvidence` and `searchEvidence` share it, and a rate-limited graph read is retried after 2 s. Checked on `david-dev` 13.26.0 (2026-12-16): a peer review of Alvaro loaded 28 items from Jira, Confluence, Loom and Goals and a search over them, with no rate-limit or evidence error in the logs. Not measured at the pace of 13 consecutive loads. |
| ✅ | **Evidence: little of the Teamwork Graph is used** (resolved 2026-12-15 by the evidence search and Loom design; history below) (user decision, 2026-12-12: search everything it offers, with its relationships, and relate it to each question). Tested on david-dev with one user: status, type and creation dates arrive and match Jira on 3 issues; `resolvedAt`, `dueAt` and description came back empty (not confirmed whether there is simply no data). `atlassianUserWorkItems` (updated) and `atlassianUserContent` (direct pages) work. PRs, goals, Loom and relationships came back empty; Loom needs scopes the app does not have, and without the scope there is no error. | Design the single collection and the per-question selection. Seed data (goal, Loom, PR, comments, due dates) so the rest can be checked. |
| ⚪ | **Token cap on evidence (600):** measured, more than enough. Between 164 and 290 tokens and 1.5–2.2 s (timeout 10 s). | Nothing. |
| 🟡 | **Token cap on summaries (800):** not measured; a review must be closed first. | Measure when closing the next test review. |
| 🟡 | **Long spinner on a review's Insights** (more than 6 s on the site). | Measure; draw KPIs and table first or show a skeleton. |

## 6. Site verifications not yet done

- ✅ **Evidence search and Loom** (2026-12-15): verified by the user on `david-dev` as a peer in a sample review: search box, type filters with counts (All, Jira, Confluence, Loom, Goals) and a Loom video as a suggestion.

- **Automatic closing at `windowCloses`** (FV-5): the only unchecked criterion of the slice.
- ✅ **Summary with the real LLM** on a closed review with 3 of 3 peer answers: checked on `david-dev` (2026-12-16), `Sample – Q4 2026` › Alana Grant shows `Summary by Rovo`. Right after `Add sample data` the queue logs a few minutes of `Summary not generated` retries while the burst of jobs runs; they complete without `gave up`, and since `10797fd` each retry logs its reason (`Summary retry …`).
- **Manager and participant without the HR role:**
  - Menu.
  - `Reviews with your team`.
  - `/insights/reviews/<id>`.
  - `My results`.
  - Rovo agent.

  They need a second account and a review launched with a manager.
- **Settings with a user who is not a Jira administrator:** that it does not appear and that the resolver returns `FORBIDDEN`.
- **Evidence sources Bitbucket and Goals** (D-08) and **Jira resolution date** within the period.
- **Confluence page restrictions** in Teamwork Graph and a site without a Confluence installation (D-10).
- **`Try again`** on the team load and the cause of `TWG_NOT_PERMITTED`.
- **Accessibility:** this review's changes, with a screen reader.

## 7. Open decisions affecting the above

- **D-07, seed data:** option B chosen and questions answered (2026-12-08); see DECISIONS.md. **Reopened by the user (2026-12-15): wanted on install.** Blocked as stated: the install event runs without a user and Teamwork Graph needs `asUser` (checked only against the `@forge/api` 8.5.1 types, not the Forge docs). Possible alternative, not decided: load it automatically the first time a Jira administrator opens the app and no sample data exists.
- **D-08:** Bitbucket and Goals not checked on the site.
- **D-10:**
  - Goals without a period filter.
  - A limit of 30 people in the signals, with a cut by `accountId` and no warning.
- **Accepted risks to review:** reference average in heatmaps (2026-12-04) and the new `history` / `selfValues` of Insights across reviews (pending confirmation).
