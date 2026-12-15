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

Legend: 🔴 blocks delivery or the demo · 🟠 important · 🟡 minor · ✅ done in this review.

---

## 1. Contest submission (Dec 22, 12:00 PST)

| | Pending | Detail |
| --- | --- | --- |
| 🔴 | **Seed data** (D-07) | Not created. Without it, the *Suggested by Rovo* panel comes up empty (`No suggestions found.`) and the main part of the app does not shine. The Definition requires it in the definition of done: "works with the seed data". Decided (2026-12-08): sample data inside the app from `Settings` (option B); design and open questions in [DECISIONS.md](DECISIONS.md), "D-07 — Sample data inside the app". |
| 🔴 | **Persisted teams query on another site** (D-06) | `teamworkGraphTeamDirectory.ts` hard-codes a `queryKey` registered for this app on `one-atlas-aklz`. `saveReviewWithPeople.ts` calls `listTeams()` with no fallback: if it fails in `production` or on the judges' site, no review can be saved. Test on a clean site and, if it fails, decide on an alternative or at least a clear error. **2026-12-09:** after reinstalling on `one-atlas-aklz` (`david-dev`), `listTeams` failed for about 30 min (08:23–08:53 UTC) with `DataFetchingException` 503 in the wizard and in Sample data; the wizard recovered (and cached the first good read), but Sample data kept failing with `TWG_atlassianTeamMembers_DataFetchingException_503`: some of the 10 parallel member reads fail intermittently. Teamwork Graph errors are now logged with field, type and status, never the message, and `retryTeamworkGraph.ts` also retries 502/503/504. Risk: with 23 teams and all retries exhausted, the worst case gets close to the resolver's 25 s limit. |
| 🔴 | **HR admin on a clean installation** (D-06) | With no saved group, whoever has `ADMINISTER` is HR admin. We still need to check that `mypermissions` works on a new site; if it fails, nobody is HR admin. |
| 🔴 | **Install link** | `forge deploy -e production`, distribution in the Forge console, and a test of the link on a clean site, accepting the `read:graph:*` and `llm` scopes. Needs the user's confirmation before deploying. |
| 🟠 | **Collaboration signals fail with `Fairview Demo Team`** | 2026-12-10, `david-dev`: `Add` in Sample data with that team, alone or together with others, gives "Sample data couldn't be added" because `reading signals` fails in under 0.5 s. The log only says `Error`. It is probably thrown by `collaboratorsGateway.ts`: an `accountId` that fails `assertAccountId`, or the goals query (`goalSignals.ts`) not answering `ok`. One problematic person brings down the whole load, and the same could happen when saving a real Draft with that team. To do: log a safe error code, without message or ids, and decide whether a person without signals should end up with signals at 0 instead of failing. Other teams (`AWS Support`, `Legal`, `Marketing`, `People Services`) load fine. **2026-12-13:** saving a Draft with the three `Fairview Demo Team` teams worked; `Add` in Sample data has not been repeated. |
| 🟠 | **Reinstall from scratch and rehearsal** | `david-dev` has test reviews with repeated names that would show up in the video. Do not delete `david-dev` data before the final reinstall. |
| 🟡 | **Video < 5 min** | A teammate makes it, following [DEMO.md](DEMO.md). |

## 2. New comment on the Definition not yet carried into the code

**Anonymity of assigned peers.** In the thread on image 03, Elena replied on 2026-12-04:

> "I confirm that the PM and the HR person should see the names of the peers. After that, the completed surveys should indeed be anonymous."

- **What the app does today (D-12):**
  - HR admin sees the names of the assigned peers only in Draft.
  - In Open and Closed they see only the `x of 3` count.
  - The manager never sees who is reviewing their people: they do not see Drafts, and in Open and Closed there are no names.
- **What is unclear:**
  - Whether "PM" means the person's manager.
  - Whether the names should also be visible in Open and Closed.
  - Whether the manager should see them.
- **Proposal:** ask in the same thread before touching anything. If it changes, D-12, the `ReviewPersonView` DTO (today without `peers` outside Draft) and the `Review rules` texts (D-11: "`Peer A/B/C`, never by name") need review. Answers would still be `Peer A/B/C` and nothing could link a name to a label.

## 3. Deviations from the Definition not yet recorded in Confluence

Carried over since Nov 30. The Definition still describes the original on these points:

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

Proposal: add an "Implementation decisions" section at the end of the Definition with one line for each. The improvements to the Definition D1–D19 in [IMPROVEMENTS.md](IMPROVEMENTS.md) §1 are also still open.

## 4. Unfinished improvement proposals

| | Block | Missing |
| --- | --- | --- |
| 🟡 | 01 | The pending count appears as `Pending reviews (N)` in the text of Jira's native menu, not with an ADS *Badge*. Not confirmed on screen. |
| 🟡 | 10 | "The logo works as the legend of all charts": today the logo and legends use the same colors, but the logo is not drawn. The name *fairview* in Outfit SemiBold lowercase is not used; the title is drawn by Jira from the manifest. To be confirmed with the user. |
| 🟡 | v2 images | Not in the page text, and the backend does not send their data: a reading sentence in the KPIs of Insights across reviews, `Biggest gap in…`, the change in each competency's header (`3.0 ↑ 0.1`), the `Hidden · 2 of 3` pill, a counter next to `Ratings by user` and a real photo in `Ratings by user`. The mentions of each theme per period will not be done (D-03, D-18). |
| 🟡 | 06 | Chart tooltips only open with the mouse. With keyboard and screen reader, the values remain in the text and in the accessible table. |

### Improvements v2 not yet done (2026-12-12)

Page [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2), captures in [`wireframes/v3/`](wireframes/v3/README.md), decisions in [`DECISIONS.md`](DECISIONS.md) ("Improvements v2"). Agreed work order: 07 → 04/05 → 06 → 03 → 01.

| | Block | Missing |
| --- | --- | --- |
| ⚪ | 02 | Gray background and containers without a border: **will not be done** (user decision: white background, cards with a border). Raise it with Elena. |
| 🟡 | 07 | Done (S1), except for what the DTO does not carry: status, date and duration in each evidence label (`Done Nov 28`, `6 min · Nov 14`); the `Jira comment` type and its icon (a comment arrives as `Jira work item`). `Loom video` is now its own evidence type `LOOM` (2026-12-15) and also stays recognized by the domain of a pasted link; the evidence label now has a `detail` line for Loom videos (`1 min · Dec 10`), still absent for the other types. If the backend rejects the save, its reason is shown instead of `Check your connection…`. The type logos are `xxsmall` (the plan asked for `xsmall`). |
| 🟡 | 04 | Done: wizard (S2) and Rovo in a large `Modal` that discards on close (S3). The text of the Rovo error inside the modal still needs approval (`…edit the questions below yourself`). |
| ✅ | 06 | Peer tooltip: not a reading defect; data was missing in the period (see §5, "Checked: peer tooltip"). |
| ✅ | 03 | Reviews list (S6): sort by header, filters and an empty state with no results. Sorting by `Status` goes `Draft` → `Open` → `Closed`; the sort order is remembered, the filters are not (they come back empty when returning from a review). |
| 🟡 | 01 | Done (S8): empty states with the texts from the v2 §01 table, in `AppEmptyState`. The illustrations are missing (Elena makes them): all use `fairview-empty-review.svg`. With no reviews, `New performance review` appears only in the empty state; `View performance reviews` is seen only by HR admin. The no-data views were checked by forcing the condition locally, not with an empty database. |
| ✅ | P-1 | Rovo themes and summaries in Insights with the ADS AI style (S7): a block in discovery and one surface card per theme or section. |
| 🟡 | Breadcrumbs | The v2 rule is "only the parent page". Two screens remain to be decided: a person's answers (`Performance reviews` or `Insights` > review > `Answers`, with D-19) and my team's review as seen by the manager (`Insights` > review, text approved in D-04). |
| 🟡 | 01 and 04 | From the closing review: `Trends need more than one review` also appears when the filter leaves fewer than 2 closed reviews; the wizard's `N questions added` notice is not updated if questions are added or deleted afterwards. |

**Closing (S9, 2026-12-14):** flow walked through on `david-dev` with the review `S9 closing check` (three `Fairview Demo Team` teams, 7 people): create, launch, answer (one self-review and one peer review), close, Insights, `View answers` and `My results`. With 1 of 3 peer answers, the averages stay hidden. `Save review` took 21.9 s with the tunnel (limit 25 s). The review stays on `david-dev` until the reinstall.

Draft comment for Elena about v2 §02 (**not published**):

> Elena, in §02 we kept Jira's white background instead of `elevation.surface.sunken`, and the containers keep their border so they stand out on white. The rest of v2 is applied on that basis. Does that work for you?

### Parked: evidence from the whole Teamwork Graph (2026-12-12)

The user leaves this for later. Goal: evidence related to each question, searched through the graph with all its relationships. This is what sets the app apart.

- **Update 2026-12-15: resolved by the evidence search and Loom design** (spec and plan in `docs/superpowers/`; see `DECISIONS.md`, "Evidence from the whole Teamwork Graph"). Loom videos, the search box, the type filters and the 15-minute collection cache are in the code; what remains is the visual check in `david-dev` (needs a deploy and the user's OK), the approval of the new `Review rules` sentence and the decision on the draft-the-comment button. The text below is kept as history.
- **Done:** queries tested on david-dev (§5); Loom and meetings scopes in the manifest, deployed and installed in Jira and Confluence on `one-atlas-aklz` (version 13). There is still no Loom query in the code.
- **Before continuing, data on `one-atlas-aklz`** from someone who is in a review, within their period: a Loom video (and a recorded meeting), a goal, a resolved issue with a due date and a comment, a Confluence page and, if there is Bitbucket, a PR.
- **Then:** repeat the graph test (Loom, meetings, goals, PRs, relationships, `resolvedAt`, `dueAt`, description) and bring the design before touching code: a single collection per reviewer, person and period; per-question selection with Rovo, which can say that nothing fits; relationships only for the candidates.
- **Decide then:** where to store the collection, the evidence type for Loom, new texts and `Review rules` (D-11).

## 5. Defects

### Fixed in this review ✅

| Defect | Fix |
| --- | --- |
| The Rovo `suggest-evidence` action took the user from the context without cross-checking it against the real identity, unlike the other two actions. | `resolveActionActor` in `resolveActionViewer.ts`, shared by the three actions. New tests: a context user different from the real one and an unreadable identity return `FORBIDDEN`. |
| `console.info` on every identity resolution (`getCurrentUser.ts`, `jiraIdentityProvider.ts`). | Removed. |
| Raw error in the logs (`getCurrentUser.ts`, `migration.ts`, `health.ts`). | `logError`, which logs only name and code. |
| `throw` in the domain (`aggregateReview.ts`, "Missing participant name or key"). | `aggregateReview` returns `Result`; `getInsights` propagates the error. |
| The evidence notice (`EvidenceStatus.tsx`) was mounted together with its `role="status"`, so it was not announced. | Region always mounted; the spacing is added only when there is a message. |
| The error of `+ Add evidence by link` was not associated with the field. | `isInvalid` and `aria-describedby` in `LabeledField`. |
| The wizard's save error was not announced. | `alert` region always mounted. |
| The wizard's save error appeared at the top, out of view of whoever pressed `Save review` at the end of Questions. | When the error appears, the page scrolls up to the header. Checked on `david-dev`. |
| With an empty name and no teams, `Save review` said `Selected teams have no members`: `saveReviewWithPeople.ts` read the teams and their members before validating the form. | Validates first with `validateReviewInput`. New test. Checked on `david-dev`: without a name it shows `Review name is required` and, with a name but no teams, `Select at least one team`. |

Checked with Playwright on `david-dev` 12.39.0 (2026-12-08), as HR admin and at 1440 px:

- **Peer form of `Test 2`:**
  - With no rating, the notice area is already mounted and leaves no gap.
  - With 5 and no evidence, the notice appears inside that area and `Next question` stays blocked.
  - `javascript:alert(1)` in `+ Add evidence by link` marks the field as invalid, with `aria-describedby` pointing to the error.
- **Wizard:**
  - The empty `alert` area leaves no gap.
  - The save error appears inside it, with its spacing.
- **Data touched:** the rating 5 on the first question of that `Test 2` review remains saved; it is test data. No review was created.
- **Rovo `suggest-evidence`** (the `Fairview` agent opened from `Ask Rovo` in Jira; from the app page the agent search does not find it): with no input it returns the pending tasks to choose from; with review, person and question it returns five Jira issues as evidence. No `FORBIDDEN` and no account identifiers in the response.

### Checked: peer tooltip (2026-12-13)

Question from Improvements v2 §06: does the tooltip come up empty because there is no shared work, or because the signals are not being read? **The signals are read; no code changes.** Checked on `david-dev` with the tunnel:

- The Draft `Review 2026` covers Jan 1 to Mar 31, 2027, a future period: there can be no work in it and the 18 tooltips say `Same team` (assignment rule 5).
- A temporary Draft with a period of Oct 1 to Dec 13, 2026 and the three `Fairview Demo Team` teams showed real counts (for example, `7 shared work items · 5 comments` or `3 co-edited pages`). The Draft was deleted afterwards.

### Open

| | Defect | Proposal |
| --- | --- | --- |
| 🟠 | **The demo cannot use the default period on `one-atlas-aklz`:** the wizard proposes the last full quarter (today, July–September 2026) and no assigned issue was created in those months, so it would show `Same team`. | In the video, set Oct 1 to Dec 31, 2026 by hand ([DEMO.md](DEMO.md)). From Jan 1, 2027 that is the default period. |
| 🟠 | **`Save review` takes close to the resolver limit:** about 20 s with 3 teams (7 people) and a past period, with the tunnel (2026-12-13; one measurement). The limit is 25 s. | Measure deployed and with a team of 10 or more before the video. |
| 🟡 | **`personKey` can be computed from outside:** `sha256(reviewId:accountId)`, with no secret. | Proposed as an accepted risk, pending confirmation (see [DECISIONS.md](DECISIONS.md), "personKey without a secret"). It always travels together with the reviewee's name, never with a peer answer, so inverting it reveals nothing the screen does not already show. An HMAC would force the `PersonKeyProvider` port to become asynchronous in seven places and a secret to be stored. |
| 🟡 | **Disabled `Next` and `Submit`** in the form (`FormActions.tsx`) receive no focus and do not say why. | `isDisabled` is kept, because the Definition asks that "Next is blocked" and it must look blocked. With the evidence notice already announced, a screen reader user hears the reason when choosing the rating. Pending confirmation (see [DECISIONS.md](DECISIONS.md)). |
| 🟡 | **The wizard lets you advance with an empty name.** `Next` goes from Details to People without a warning; the error only comes on `Save review`. | Validate each step on `Next`, with the error next to the field. The Definition is met in the backend; this is UX. The wizard's errors are not associated with their field either: the backend does not say which field fails. |
| 🟡 | **Calibration missing without explanation:** with teams of fewer than 3 reviewers it is suppressed entirely, and HR cannot tell "there is none" from "it is hidden". | Show the block with the hidden-data text. Needs a new approved text. |
| 🟡 | **`setManager` does not validate account type or status, or length.** | Same filter as `jiraUserSearch.ts`. |
| 🟡 | **Question suggestions discarded entirely** (`no usable suggestions`): seen once in about 33 calls (2026-12-12), with the full response. Not reproduced in 18 more; cause unknown. | Log in the backend how many each filter rule discards (counts only, no text) and, if it returns, adjust the rule. |
| 🔴 | **Evidence: Teamwork Graph cuts off on rate limit** (`RATE_LIMIT_EXCEEDED`, seen in Jira and Bitbucket, 2026-12-12). Each question repeats the search across the four sources, even though it depends only on the person and the period. If all fail, `Suggestions couldn't be loaded.` appears; if some fail, fewer evidence items or `No suggestions found.` appear without warning. Seen in 3 of 13 consecutive loads, at a test pace (one every few seconds). | Search once per reviewer, person and period and reuse it across all questions. The key includes the reviewer because the search runs with their permissions. Where to store it is still to be decided. |
| 🟡 | **Evidence: little of the Teamwork Graph is used** (user decision, 2026-12-12: search everything it offers, with its relationships, and relate it to each question). Tested on david-dev with one user: status, type and creation dates arrive and match Jira on 3 issues; `resolvedAt`, `dueAt` and description came back empty (not confirmed whether there is simply no data). `atlassianUserWorkItems` (updated) and `atlassianUserContent` (direct pages) work. PRs, goals, Loom and relationships came back empty; Loom needs scopes the app does not have, and without the scope there is no error. | Design the single collection and the per-question selection. Seed data (goal, Loom, PR, comments, due dates) so the rest can be checked. |
| ⚪ | **Token cap on evidence (600):** measured, more than enough. Between 164 and 290 tokens and 1.5–2.2 s (timeout 10 s). | Nothing. |
| 🟡 | **Token cap on summaries (800):** not measured; a review must be closed first. | Measure when closing the next test review. |
| 🟡 | **Long spinner on a review's Insights** (more than 6 s on the site). | Measure; draw KPIs and table first or show a skeleton. |

## 6. Site verifications not yet done

- **Automatic closing at `windowCloses`** (FV-5): the only unchecked criterion of the slice.
- **Summary with the real LLM** on a closed review with 3 of 3 peer answers.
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

- **Anonymity of assigned peers:** see §2.
- **D-07, seed data:** option B chosen and questions answered (2026-12-08); see DECISIONS.md.
- **D-08:** Bitbucket and Goals not checked on the site.
- **D-10:**
  - Goals without a period filter.
  - A limit of 30 people in the signals, with a cut by `accountId` and no warning.
- **Accepted risks to review:** reference average in heatmaps (2026-12-04) and the new `history` / `selfValues` of Insights across reviews (pending confirmation).
