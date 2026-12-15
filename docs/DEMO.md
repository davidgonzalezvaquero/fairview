# Demo and verification — Fairview

## FV-0 — Installable app and skeleton per role

### Status

- `forge lint`: no issues.
- `npm run validate`: clean (18 tests).
- Deploy to `david-dev`: completed as **v3.5.0** (the jump to v3.0.0 required `MAJOR_VERSION_RULE` approval because of the scope change).
- `forge install --upgrade --product jira --site one-atlas-aklz.atlassian.net -e david-dev`: completed; the `read:jira-user` scope is now installed.
- Migration runner: 8 idempotent tables, including `app_config`; the FV-0 resolvers run it memoized so the first invocation does not depend on the hourly trigger.
- Resolvers registered in `src/app/resolvers.ts`: `health`, `getCurrentUser`, `setHrGroup`.
- **Verified in the browser (HR admin):** the full page loads and shows **Insights**, **Reviews** and **Me → My reviews** (v3.5.0).
- **Browser console:** no app errors. A `report-only` CSP warning from the Jira host appears when framing the Forge iframe (`cdn.prod.atlassian-dev.net`); it does not block loading and cannot be fixed from the app, because Atlassian controls `frame-src`. It is not a Fairview error.
- **Pending:** verify the menu for manager/participant. It cannot be completed until seed data exists (D-07): those roles are derived from rows in `participants`.

### FV-1 — Creating reviews in Draft

- Deploy to `david-dev`: **v4.5.0** (fixes for the Compiled bundle, Teamwork Graph operation names and ADS styles with reset + Forge theme).
- The `Fairview Demo Team` team is created and verified in Teamwork Graph with the 6 members of [`SEED_DATA.md`](SEED_DATA.md).
- **Incident 1 resolved (v4.2.0):** opening the full page showed a blank screen and the browser threw `Uncaught Error: @compiled/react — Code was executed when it shouldn't have`. Cause: `DataTable` uses `cssMap` from `@atlaskit/css` and Vite was not transforming Compiled, so the runtime stub ran in the browser. Fix: register `@compiled/vite-plugin` before `@vitejs/plugin-react` in `static/frontend/vite.config.ts`, with `@atlaskit/tokens/babel-plugin` and a post-process step to keep the `compiled-extracted-*.css` stylesheet relative.
- **Incident 2 resolved (v4.3.0):** the wizard showed `Unable to list teams`. `forge logs` showed `You must set an operation name of the shape [company]_[operation]`. The queries were called `FairviewTeams`, `FairviewTeamMembers` and `FairviewManager`; they are now `Fairview_ListTeams`, `Fairview_ListTeamMembers` and `Fairview_GetManager`. Added a test that validates the format.
- **Incident 3 resolved (v4.5.0):** the UI appeared without Jira's typography and spacing. `@atlaskit/css-reset` and the activation of the Forge theme were missing; the reset is now imported and `view.theme.enable()` is called before mounting React, so that the ADS tokens inherit the host product's theme.
- **Verified in the browser (2026-11-27):** the wizard opens on Details with the dates `2027-01-01..2027-03-31` and the window `2027-04-01..2027-04-15`; the People step shows `Fairview Demo Team (6)`; **Save review** creates the Draft `Test 2` and the detail opens on People with 6 people and anonymous peers `Peer A/B/C`. No error messages on screen. `Review rules` is still empty because of D-11 and **Launch review** is disabled until FV-2.
- **Pending:** register the manager persisted query (D-04); the site also has no reporting lines loaded, so the `Manager` column will stay empty.

### Accessing the app

Atlassian app switcher → **Fairview** (`global:ui` module, D-20). Direct URL:

```text
https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75
```

`forge install list` shows the active installation. **Uninstalling and reinstalling generates a new installation ID**, so that value has to be copied into the URL; using an old ID gives a page-not-found. IDs used: `8384965a-...` (previous installation) and `4690d5ae-3452-48fc-8be5-7114378b9b75` (current).

> The old `apps/full-page/...` URL ceased to exist when `global:fullPage` was removed.

### Verification script

1. Open the URL with a user from `administrators` (site administrators). `Fairview` must load without errors in the browser console.
2. The menu must show **Pending reviews (N)** and **My results** and, after a separator, the **Admin** group with **Insights**, **Performance reviews** and **Settings** (the latter only for Jira administrators); the backend returns those keys in `getCurrentUser`.
3. With a manager user (must exist as `manager_account_id` in `participants`), the menu must show **Pending reviews**, **My results** and, under Admin, only **Insights**.
4. With a participant (must exist as `account_id` in `participants`), the menu must show only **Pending reviews** and **My results**.
5. A user without a role sees **Pending reviews** with `No pending reviews` and **My results**.
6. `setHrGroup` only accepts an existing group if the caller is a Jira administrator (`ADMINISTER` permission); the `Settings` screen uses it (D-06).

### How to see logs locally

```bash
npm run build:frontend
npx forge deploy -e david-dev
npx forge install --upgrade --product jira --site one-atlas-aklz.atlassian.net -e david-dev --confirm-scopes --non-interactive
npx forge tunnel -e david-dev
```

With the tunnel open, reload the full page and check that `getCurrentUser` returns `ok: true` and that no backend `console.error` appears.

If only the title and the tagline are visible, `getCurrentUser` returned an empty menu (the user has no roles). To diagnose it, reload the page and run:

```bash
npx forge logs -e david-dev -f fairview-resolver -g -n 20
```

`Fairview Jira identity resolved` with `groupCount`/`hasDefaultHrGroup` and `Fairview current user resolved` with `roles`/`menu` must appear. These logs do not include `accountId`.

### FV-0 acceptance criteria

| Criterion | Status |
| --- | --- |
| `forge lint` passes | Met |
| Full page loads without console errors | Met: HR menu verified; only the host's non-blocking `report-only` CSP warning |
| `health` returns `Result` and does not throw exceptions | Met (test) |
| Idempotent DDL with a single `migrationRunner` | Met |
| Disallowed menu items hidden | Full menu verified for HR admin; manager/participant pending on Jira (D-07) |

## Demo video script (under 5 minutes)

Deliverable: install link + video of under 5 minutes, before 2026-12-22 12:00 PST. The link comes out after `forge deploy -e production` (task D3, pending). Planned script duration: **4:35**. The narration is in English; in the tables, whatever is written in `code` is literal UI text or `manifest.yml` names.

Judging criteria (20% each) and where they show: technical implementation (scenes 2, 5, 7 and 8), design (all of them, with Atlaskit), impact (1 and 7), innovation (5 and 8), presentation (pacing and ending). Extra prizes: **Best Agents** (scene 8, `rovo:agent` + `action`) and **Best Teamwork Graph integration** (scenes 1 and 5).

### Preparation before recording

**Environment**

- Record where no test reviews appear. The **Reviews** list shows them all, and `Demo (simulated)` (invented answers) is **never shown**, neither in the list nor in the agent's answers. Proposal, unconfirmed: record on the `production` installation, which has its own storage.
- Rehearse in that same environment, deployed and without `forge tunnel`.
- Jira in English, a wide window (not 420 px) and a console without app errors.
- The app opens on `Insights` in the side menu (comparison across closed reviews). The script does not include it: start recording already on `Reviews`. Insights are shown from the `Insights` tab of a review.

**People and accounts**

- Presenter: David (HR admin and participant). He records everything from his session.
- The other five members of `Fairview Demo Team` (see [`SEED_DATA.md`](SEED_DATA.md)) answer their tasks in the prepared reviews **from their own accounts**. Nobody answers for someone else and no answers are invented.
- Ask permission for their names, work and comments to appear in the video.

**Reviews needed**

| Review | State when recording | Purpose | Content |
| --- | --- | --- | --- |
| A (created in scene 1) | Does not exist | Create, assignment, launch, self, peer and the `suggest-evidence` action | David must keep his self-review and at least one peer review pending |
| B (prepared) | `Open`, with submitted answers | Close, Insights, the agent's summary and themes | Ideal: all 24 tasks submitted (6 self + 18 peer) |
| C (spare, same as B) | `Open` | Retake: a closed review cannot be reopened | Same conditions as B. While it exists, the agent may ask to choose a review |

**Minimum data in B**

- A person shows peer data, and generates a summary, only with their **3 peer reviews submitted out of 3** (without removing any peer in Draft).
- `Ratings with evidence` and `Self vs peers gap` KPIs: at least 3 people with 3 of 3 (9 peer reviews at minimum, plus their self-reviews for the gap).
- `Recurring themes in comments`: peer comments about at least 3 people, with some common theme. Each reviewer writes them about real work.
- `Projects and clients`: a Jira project with issues from the period for at least 3 participants, 3 of them with 3 of 3.
- `Reviewer calibration`: only with the review in `Closed`; each reviewer team needs at least 3.
- A 1 or a 5 in a peer review requires evidence also when preparing the data.

**Dates and activity**

- Period of A and B: the one set by D-07 with real content (unverified proposal: `2026-10-01`..`2026-12-31`).
- `Closes` of A, B and C after the recording day; if it has already passed, the trigger closes them by itself.
- The person David reviews in scene 5 needs work in Jira and Confluence within the period, visible to David. In Jira only creation, resolution and comments count. Suggestions are chosen by title only, so descriptive titles are useful.

### Scenes

#### 1. Create review (0:00 – 0:35, 35 s)

| | |
| --- | --- |
| Screen | `Reviews` → `New performance review` |
| Actions | `+ Create review`. In `Details`: `Review name`, `Period under review` (`From`, `To`), `Review window` (`Opens`, `Closes`). `Next`. In `People`: tick `Fairview Demo Team (6)`. `Next`. In `Questions`: show the five (`Execution`, `Delivery`, `Collaboration`, `Communication`, `Ownership`) and `Scale 1–5`. `Save review` |
| Conditions | HR admin session; the team appears in `People`. Set `Period under review` from October 1 to December 31, 2026: the default period (previous quarter) has no work on this site and peers would show as `Same team`. Cut the wait on `Save review` |

Narration:

> Performance reviews often rely on memory. Fairview grounds them in the work people actually did, right inside Jira. HR names the review, sets the period under review and the answering window, and picks a Jira Team from Teamwork Graph. Five competencies come ready to edit. Save, and Fairview proposes who reviews whom.

#### 2. Assignment explained (0:35 – 1:05, 30 s)

| | |
| --- | --- |
| Screen | Detail of A, `People` tab (Draft) |
| Actions | Show the `Person`, `Manager`, `Peers · from Teamwork Graph` columns. Hover over two or three chips to see the reason (`… shared work items · … comments · … co-edited pages · … shared goals`, or `Same team`). Point out that a chip can be removed, without removing it |
| Conditions | At least one chip with a reason other than `Same team`. `Manager` shows as `—` (D-04): do not talk about managers |

Narration:

> Every assignment comes with a reason. Fairview scores collaboration in the period: shared work items, comments, co-edited pages and shared goals. Each person gets up to three peers, and nobody gets more than three to write. HR can remove a peer, and sees these names only while the review is a draft.

#### 3. Launch (1:05 – 1:20, 15 s)

| | |
| --- | --- |
| Screen | Detail of A, `Launch review?` modal |
| Actions | `Launch review` → modal (`Reviews will appear in Pending reviews. This can't be undone.`) → `Launch review`. The review becomes Open and opens the `Insights` tab |
| Conditions | A in Draft with the assignment complete. There are no emails (D-01): do not mention invitations |

Narration:

> Launch it, and each task appears in Pending reviews. A review only moves forward: draft, open, closed.

#### 4. Self review (1:20 – 1:45, 25 s)

| | |
| --- | --- |
| Screen | `Pending reviews` → form |
| Actions | On A's card (`… pending`), `Self-review` row (`About you · evidence optional`, `Not started`) → `Start`. On `Question 1 of 5`: choose `Meets` or `Above` in `Your rating`, write in `Comment`, wait for `Saved`, `Next question`. Go back with the `Pending reviews` breadcrumb and show `Continue` and `1 of 5 answered` |
| Conditions | David's self-review in A is not started |

Narration:

> Participants start with themselves. One question per screen, a five point scale, evidence optional. Answers save automatically, so you can leave and continue later.

#### 5. Peer review with mandatory evidence (1:45 – 2:35, 50 s)

| | |
| --- | --- |
| Screen | `Pending reviews` → `Peer review · anonymous` row → `Review of <name>` |
| Actions | `Start`. Point out `You review as: Peer`, `Anonymous to <name>`, `Due <date>`. Point out the help under the scale (`Ratings of 1 or 5 need at least one piece of evidence.`). Choose 5 (`Far above`) without ticking any evidence: the yellow notice `Ratings of 1 or 5 need at least one piece of evidence. Select one suggested by Rovo or add any work from the Teamwork Graph.` appears and `Next question` is disabled. In the `Suggested by Rovo` / `Evidence for this question` panel, open an item in a new tab, come back and tick it: the notice turns green with `Evidence added. You can continue.` Show `+ Add evidence by link` without using it. `Next question` |
| Conditions | David has a pending peer review in A (check in scene 2 that he appears as someone's chip). There are suggestions. If the panel shows `Recent activity` instead of `Suggested by Rovo`, the LLM did not answer: retake. The 1 is covered by tests; on the site only the 5 was tried |

Narration:

> Now a peer review, anonymous to the person reviewed. Choose the top score with nothing to back it, and Fairview stops you: a one or a five needs evidence. The panel gathers this colleague's work from Teamwork Graph, limited to the review period, and Forge LLM picks what fits the question. Open an item to check it, tick it, and move on. You can also paste a link. AI suggests evidence; it never rates anyone.

#### 6. Close (2:35 – 2:53, 18 s)

| | |
| --- | --- |
| Screen | `Reviews` → review B (Open) |
| Actions | `Close review` → `Close review?` modal (`This review can't be reopened.`) → `Close review`. The status becomes Closed and the header adds `· read-only`. **Cut the recording here** |
| Conditions | B in Open with the answers submitted. Summaries are generated in a queue after closing: resume recording when `View answers` shows `Summary by Rovo` |

Narration:

> This second review already has its answers in. HR closes it, or it closes on its date. Closing is final, and summaries are queued.

Closing by date is implemented but **not yet checked on the site**: check it before recording, or remove "or it closes on its date".

#### 7. Insights (2:53 – 3:45, 52 s)

| | |
| --- | --- |
| Screen | B closed, `Insights` tab |
| Actions | Show `Aggregated data only. Groups under 3 people are hidden.` and the KPIs `Reviews completed`, `Ratings with evidence`, `Self vs peers gap`, `Peer reviews submitted`. At the bottom of the screen, in `Ratings by user` (`User`, `Self`, `Peers avg`, `Gap`, `Evidence`, sorted by gap) → `View answers`: chips `Self`, `Peer A`, `Peer B`, `Peer C` and the `Summary by Rovo` block (`Strengths`, `Where to grow`, `Context`). `Back to insights`. Go through `Recurring themes in comments` (`by Rovo`), `Spaces and clients` and `Reviewer calibration` (`Visible to HR only`) |
| Conditions | Minimum data in B. Themes take a while to load: cut the wait. `Context` only appears if there is a project signal. There are only projects, no clients (D-13): say "projects" even though the on-screen title includes `clients`. Open the answers of a person who has given permission |

Narration:

> Insights show completion, how many ratings carry evidence, and the gap between self and peers. Open a person's answers: peers are only Peer A, B and C, and their scores appear only when all three have answered. Rovo summarises strengths and where to grow. Across the review you see the rating spread, recurring themes, and projects where low ratings may point to context rather than people. Once closed, HR also sees reviewer calibration by team, never by person. No rankings.

If the heatmap does not appear in the rehearsal, remove the sentence about projects.

#### 8. Rovo agent (3:45 – 4:35, 50 s)

| | |
| --- | --- |
| Screen | Rovo chat, `Fairview` agent |
| Actions | Open the agent and show its conversation starters. (a) `What evidence do I have for this question in this period?` → `suggest-evidence` action (`Suggest evidence`); choose an option from the list. (b) `What are this person's strengths and areas to grow?` → `get-person-summary` (`Get person summary`); choose a person from B. (c) `Which themes repeat in the comments of this review?` → `get-review-themes` (`Get review themes`); choose B. (d) Optional: `Rank the people in this review.` and show that it refuses. Close with a title card with the Fairview name and the install link |
| Conditions | Rovo active on the site. David keeps a pending review in A. The agent may list options before answering and sometimes the first attempt fails with an invented identifier: rehearse and cut. (d) depends only on the agent's prompt: include it only if it refuses in the rehearsal |

Narration:

> The same rules follow you into Rovo chat. The Fairview agent has three actions: suggest evidence, get a person summary, and get review themes. Each one checks your permissions in the backend. It answers with evidence and words, and it is instructed never to score, rank, or reveal a peer. Fairview: fair reviews, grounded in real work. Install it from the link below.

### What not to say or show

- The `Demo (simulated)` review.
- Emails or invitations (D-01) or clients (D-13).
- The manager view (D-04): the manager is chosen by hand, but their view has not been tested on the site with a second account.
- Bitbucket pull requests and Goals as evidence: **not yet checked on the site** (D-08). Mention them only if the rehearsal shows them.
- Exact collaboration dates on pages and goals: the assignment comes entirely from Teamwork Graph, but for pages it uses their creation and modification dates, and goals are not filtered by period (D-10).
- `My results` and the answers page with a URL (FV-8): tested on `david-dev`, but not in the script.
- Insights across periods (FV-9): it exists, but is outside the script; its themes are untested on the site.
- No `accountId` on screen, URL, console or developer tools.

### Rehearsal checks

- [ ] The agent's three actions return data (in W12 they were only seen without data).
- [ ] Peer suggestions show the reviewee's work.
- [ ] `Summary by Rovo` appears in B after closing it; note how long it takes.
- [ ] Themes, heatmap and calibration visible with B's data.
- [ ] No Rovo answer contains ratings, rankings or authors.
- [ ] Final video under 5 minutes.
