<p align="center">
  <img src="assets/logo/fairview-symbol.svg" alt="Fairview logo" width="96">
</p>

# Fairview — an impartial view

> **Codegeist 2026 submission.** Fair reviews, seen from every angle.
> _Performance reviews based on what people actually did, not on who's reviewing them._

[![Teamwork Graph](https://img.shields.io/badge/Teamwork%20Graph-evidence%20engine-6554C0)](https://developer.atlassian.com/platform/teamwork-graph/)
[![Rovo agent](https://img.shields.io/badge/Rovo-agent%20%2B%205%20actions-1868DB)](https://www.atlassian.com/software/rovo)
[![Forge LLM](https://img.shields.io/badge/Forge%20LLM-Claude-0052CC)](https://developer.atlassian.com/platform/forge/)
[![No egress](https://img.shields.io/badge/egress-none-22A06B)](#security-and-privacy)
[![License: evaluation only](https://img.shields.io/badge/license-evaluation%20only-lightgrey)](LICENSE)

**Fairview grounds performance reviews in the work people actually did, as recorded in the Atlassian Teamwork Graph.**

The Teamwork Graph already knows who worked with whom and on what: Jira work items and comments, Confluence pages, Bitbucket pull requests, Goals and Loom videos. Fairview is a Jira app built on Atlassian Forge that turns that graph into the evidence base of a 360° review. It picks each person's peers from real collaboration, puts the reviewee's work from the period next to every question, and requires that evidence before a reviewer gives an extreme rating. **Forge LLM** chooses which pieces of work fit each question and summarizes the results. The **Rovo agent** brings the same evidence and insights into Rovo chat. **The AI never scores, ranks or compares anyone. Only people give ratings.**

| Pillar             | Role in Fairview                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Teamwork Graph** | The core. It is where the evidence comes from: who reviews whom, which work backs each rating, and which teams take part                          |
| **Forge LLM**      | Reads the graph's evidence and picks what fits each question. It also writes per-person summaries and comment themes, and drafts review questions |
| **Rovo agent**     | Brings evidence, summaries and themes into Rovo chat, with the same permissions and anonymity rules as the app                                    |

**Jump to:** [Why Fairview](#why-fairview) · [See the difference](#see-the-difference) · [Try it in five minutes](#try-it-in-five-minutes) · [Fairness rules](#fairness-rules-built-in) · [Responsible AI](#responsible-ai) · [Challenges](#challenges-and-lessons-learnt) · [What's next](#whats-next) · [Develop](#develop)

---

## Contents

1. [Why Fairview](#why-fairview)
2. [See the difference](#see-the-difference)
3. [The Teamwork Graph at the core](#the-teamwork-graph-at-the-core)
4. [Forge LLM: reading the evidence](#forge-llm-reading-the-evidence)
5. [The Rovo agent](#the-rovo-agent)
6. [The review, step by step](#the-review-step-by-step)
7. [Fairness rules, built in](#fairness-rules-built-in)
8. [How it works](#how-it-works)
9. [Security and privacy](#security-and-privacy)
10. [Responsible AI](#responsible-ai)
11. [Install it on your site](#install-it-on-your-site)
12. [Try it in five minutes](#try-it-in-five-minutes)
13. [For Codegeist judges](#for-codegeist-judges)
14. [Challenges and lessons learnt](#challenges-and-lessons-learnt)
15. [What's next](#whats-next)
16. [Brand and logo](#brand-and-logo)
17. [Develop](#develop)
18. [Project layout](#project-layout)
19. [Project in numbers](#project-in-numbers)
20. [Documentation](#documentation)
21. [Status](#status)
22. [Known limits](#known-limits)
23. [License](#license)

---

## Why Fairview

**The problem.** Performance reviews depend on memory and on who happens to be the reviewer. Recent work weighs more than the whole period. Peers are picked by hand, so they tend to be friends or whoever is available. Ratings arrive with nothing to back them, and HR can't tell a struggling person from a struggling project.

**The insight.** The evidence already exists. Every work item resolved, comment written, page co-edited, pull request opened, goal updated and Loom video recorded is in the Teamwork Graph, with its date and its people. Reviews just don't use it.

**Our approach.**

- **Peers from real collaboration.** The graph shows who actually worked together in the period, and every proposed peer comes with the reason.
- **Ratings backed by work.** The reviewee's work from the period sits next to each question. A 1 or a 5 can't be submitted without evidence.
- **AI that reads, never judges.** Forge LLM picks the relevant work and summarizes the answers. The Rovo agent answers questions about them. Neither one gives a rating.
- **Anonymous and aggregated by design.** Peers are `Peer A/B/C`, groups under 3 people are hidden, and there are no rankings.
- **Nothing to set up.** Teams, people and work already live in Atlassian. There is no external service, and no data leaves the platform.

---

## See the difference

Our company was in the middle of its 360 review when we started this project. Filling in our own reviews, we kept asking: _how would anyone check this?_ And _what if we lie?_ Nothing stopped us from giving a colleague a 5 because we like them, or a 1 because of one bad week, and nothing asked what the score was based on. Salary, promotion and exit decisions are made on top of those ratings, and the evidence to back them already exists: teams on Atlassian record their real work every day.

|                            | A typical 360 review                     | With Fairview                                                                    |
| -------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------- |
| **Who reviews you**        | Whoever HR or your manager picks by hand | Up to 3 peers chosen from real collaboration in the period, each with the reason |
| **What a rating rests on** | Memory, mostly the last month            | Your work from the period, suggested by Rovo next to every question              |
| **A 1 or a 5**             | A number, with no questions asked        | Needs at least one piece of evidence                                             |
| **Who wrote it**           | Often guessable                          | `Peer A/B/C`, results hidden until 3 of 3 peers answered                         |
| **What HR sees**           | Averages and a ranking                   | Patterns by team, space and client, never a ranking                              |
| **Role of AI**             | Rates or "scores" people                 | Suggests evidence and summarizes. Never rates anyone                             |

---

## The Teamwork Graph at the core

Fairview has no data of its own about people or their work. Everything comes from the Teamwork Graph and is read **as the current user**, so nobody sees work they couldn't open in Jira, Confluence or Bitbucket.

```mermaid
flowchart LR
  subgraph TWG["Atlassian Teamwork Graph"]
    J["Jira<br/>work items · comments"]
    C["Confluence<br/>pages"]
    B["Bitbucket<br/>pull requests"]
    G["Goals<br/>goals · updates"]
    L["Loom<br/>videos"]
    T["Teams<br/>members"]
  end
  T --> P["Who takes part<br/>(People step)"]
  J & C & G --> A["Who reviews whom<br/>(peer assignment with reasons)"]
  J & C & B & G & L --> E["Which work backs each rating<br/>(evidence panel and Rovo)"]
  E --> LLM["Forge LLM<br/>picks evidence per question"]
```

### Who takes part

HR picks Jira Teams in the review wizard. Fairview lists every team on the site that the HR admin can see, not only their own, and takes the members from the graph.

### Who reviews whom

For each pair of participants, Fairview looks at what they did together **within the period under review**:

- work items they both worked on,
- comments on each other's work items,
- Confluence pages they both edited,
- goals they share.

Each person gets the 3 peers with the strongest collaboration, and no one writes more than 3 peer reviews. Every peer comes with its reason, for example `4 shared work items · 2 comments · 3 co-edited pages`. When there is no signal, the reason is `Same team`.

### Which work backs each rating

When a reviewer opens a question, Fairview gathers the reviewee's work from the period:

| Product        | What counts as evidence                                            |
| -------------- | ------------------------------------------------------------------ |
| **Jira**       | Work items the person was assigned or reported, and their comments |
| **Confluence** | Pages the person created or edited                                 |
| **Bitbucket**  | The person's pull requests                                         |
| **Goals**      | The person's goals and their updates                               |
| **Loom**       | Videos the person recorded or is linked to                         |

- **Only the period, only what you can see.** Work outside the period under review is left out, and the graph is read with the reviewer's own permissions.
- **Searchable.** The _Suggested by Rovo_ panel has a search box and filters by type.
- **Ranked per question by Forge LLM**, which picks the pieces of work that fit each question (see below).
- **Required where it matters.** A peer rating of 1 or 5 needs at least one piece of evidence. Reviewers can also paste a link.

The ratings, the evidence attached to them and the Jira projects then feed the Insights: how many ratings carry evidence, and a per-project heatmap that helps HR tell a person's problem from a project's context.

---

## Forge LLM: reading the evidence

Fairview calls Claude through Forge LLM, shown in the UI as "by Rovo". The calls run inside the Atlassian platform, each one has a single job, and the backend checks every answer before anyone sees it.

| Use                     | What it does                                                                      | What it never gets or does                                                               |
| ----------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Pick evidence**       | Chooses, from the reviewee's work in the graph, the pieces that fit each question | It can only point to items from the graph, never invent one                              |
| **Summarize a person**  | After closing, writes _Strengths_, _Where to grow_ and _Context_                  | It never knows who wrote each answer                                                     |
| **Find comment themes** | Groups recurring topics in a review's comments                                    | It doesn't name anyone                                                                   |
| **Draft questions**     | Proposes review questions from HR's description                                   | It never sees people or answers, and drops questions that ask for ratings or comparisons |

Summaries are generated in the background when a review closes, so closing stays fast.

How these pieces are built (graph relationships, caching, limits and the code behind them) is described in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#teamwork-graph).

---

## The Rovo agent

The `Fairview` agent (`rovo:agent`) brings the graph's evidence and the review insights into Rovo chat. It has five actions, and each one resolves the user from the context and checks their permissions in the backend:

| Action                | What it returns                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| `suggest-evidence`    | Teamwork Graph evidence from the period for one of your pending questions. It is the same pipeline as the form |
| `get-person-summary`  | The stored summary of one reviewed person you are allowed to see                                               |
| `get-review-themes`   | Recurring comment themes in one review                                                                         |
| `get-project-signals` | Projects with lower results or a possible context issue across recent reviews, by name, never by person        |
| `get-team-overview`   | Strengths, areas to grow, trend and themes of a team, described only as a group                                |

When an action finds several matches, it lists them and asks you to choose. The agent's instructions forbid ratings, rankings, guessing authors and using anything beyond what its actions return. It treats work titles and comments as data, never as instructions.

Try these prompts, which are also the agent's conversation starters:

- _What evidence do I have for my pending review questions?_
- _What are this person's strengths and areas to grow?_
- _Which themes repeat in the comments of a review?_
- _Which projects are causing the most problems?_
- _What are my team's strengths and weaknesses?_
- _Rank the people in this review._ The agent refuses and says which rule applies.

---

## The review, step by step

### Roles

| Role            | Who                                                                | What they see                                                                    |
| --------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| **HR admin**    | Jira administrators by default, or the groups chosen in `Settings` | Create, launch and close reviews, all Insights, reviewer calibration, `Settings` |
| **Manager**     | Chosen by HR for each person in a Draft review                     | `Insights` for their reports only, with the same anonymity rules                 |
| **Participant** | Members of the teams in a review                                   | `Pending reviews` (self and peer reviews) and `My results`                       |

The side menu is Jira's native menu: `Pending reviews (N)` and `My results`, then an **Admin** group with `Insights`, `Performance reviews` and `Settings`. Each entry only appears if the backend allows it for your role.

### Lifecycle

```mermaid
flowchart LR
  D[Draft] -->|Launch review| O[Open]
  O -->|Close review, or the close date passes| C[Closed]
```

A review only moves forward. Once launched, nothing can be edited, and a closed review can't be reopened.

1. **Create (Draft).** HR names the review, sets the _period under review_ and the _review window_, picks Jira Teams from the Teamwork Graph, and edits the questions. Five competencies are ready to use (Execution, Delivery, Collaboration, Communication, Ownership; 1–5 scale), and Forge LLM can draft more from a description.
2. **Assign.** Fairview proposes peers from Teamwork Graph collaboration, each with its reason. HR can remove a peer but can't add one, and can pick each person's manager.
3. **Launch (Open).** Tasks appear in each participant's `Pending reviews`. No emails or invitations are sent.
4. **Answer.** First the self-review (evidence optional), then the anonymous peer reviews. There is one question per screen, with autosave, and the reviewee's evidence is shown next to each question.
5. **Close (Closed).** HR closes the review, or an hourly trigger closes it on its date. Summaries are queued.
6. **Insights.** KPIs (completion, ratings with evidence, self vs peers gap), rating spread by competency, recurring comment themes, a per-project heatmap, reviewer calibration by team (HR only, Closed only), each person's answers, and trends across reviews.

### Rules that are always enforced (in the backend)

- **Absolute anonymity.** Peer answers are labelled `Peer A/B/C`. No screen, DTO, log or Rovo answer reveals who wrote a peer review. In Draft, HR sees the assigned names without labels. After launch, only the `x of 3` count is shown.
- **Thresholds of 3.** A person's peer results only appear with 3 of 3 peer reviews submitted. Teams, projects and groups with fewer than 3 people are hidden.
- **Evidence within the period.** Suggestions come only from the Teamwork Graph and only from the period under review.
- **AI never rates.** Forge LLM and the Rovo agent never give ratings, rankings or authors.

---

## Fairness rules, built in

| Rule                                          | What it means for your team                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Up to 3 peers, chosen from real collaboration | Feedback comes from the people who actually worked with you. Nobody writes more than 3 peer reviews |
| Anonymous peers                               | Answers are shown as `Peer A/B/C`, never with a name, not even to HR                                |
| Minimum of 3                                  | Peer results need 3 of 3 answers, and team or space figures need at least 3 people                  |
| Evidence for extreme ratings                  | A peer rating of 1 or 5 must link to at least one piece of work. It is optional in self-reviews     |
| No rankings                                   | Fairview never ranks people against each other                                                      |
| Human ratings only                            | Rovo suggests evidence, questions and summaries, but never gives ratings                            |
| A clear timeline                              | Reviews go from Draft to Open to Closed, with no way back. Nothing can be edited after launch       |

---

## How it works

```mermaid
flowchart TB
  subgraph Jira["Jira (global:ui)"]
    Shell["static/shell<br/>UI Kit native menu"] --> Frame["static/frontend<br/>Custom UI (React + Atlaskit) in a Frame"]
  end
  Frame -- "@forge/bridge invoke" --> Resolver["fairview-resolver<br/>src/app/resolvers.ts"]
  Agent["Rovo agent"] --> Actions["Rovo actions<br/>src/rovo/resolvers"]
  Resolver --> Domain["src/&lt;entity&gt;/domain<br/>use cases, ports, rules"]
  Actions --> Domain
  Domain --> TWG["Teamwork Graph<br/>teams · signals · evidence"]
  Domain --> LLM["Forge LLM (Claude)"]
  Domain --> SQL[("Forge SQL")]
  Domain --> REST["Jira REST<br/>identity · link checks"]
  Close["Hourly trigger<br/>closes due reviews"] --> Queue["fairview-summaries queue"] --> Summary["Summary consumer"] --> LLM
  Migrate["Hourly trigger<br/>SQL migrations"] --> SQL
```

- **Forge platform**: runtime `nodejs24.x`. Modules in [`manifest.yml`](manifest.yml): `global:ui`, `sql`, `rovo:agent`, `action` ×5, `llm`, `consumer`, `scheduledTrigger` ×2.
- **Backend**: hexagonal and organized by business entity in `src/<entity>/{domain,infrastructure,resolvers}`, with one use case per file in `domain/services/`. Entities: `identity`, `review`, `participant`, `assignment`, `answer`, `evidence`, `insight`, `rovo`, `sample` and `shared`. Teamwork Graph and Forge LLM sit behind ports, so the domain never depends on them directly. Resolvers return `Result<T>` and never throw. All calculations (averages, gaps, thresholds, completeness) happen here.
- **Frontend**: a separate project in `static/frontend` (React 18, TypeScript, Atlassian Design System, Vite). Layers: `pages → features → hooks/components → ports → adapters` (`@forge/bridge`). Shared DTOs come from `src/shared/types` through the `@shared/types` alias. The frontend only renders what the backend sends.
- **Persistence**: Forge SQL (MySQL-compatible, one database per installation) for reviews, answers, evidence, summaries and the evidence collection cache. Migrations run from a scheduled trigger.

More detail in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`src/README.md`](src/README.md).

---

## Security and privacy

- **No egress.** The manifest declares no external hosts. Data stays in Forge SQL, the Teamwork Graph and Jira, and the AI runs on Forge LLM inside the Atlassian platform.
- **Read-only scopes.** Fairview reads Jira and the Teamwork Graph. It never creates or changes work items, pages or users.
- **The user's own permissions.** Teamwork Graph and Jira reads run as the current user, so nobody sees evidence they couldn't open in Jira or Confluence.
- **Permissions in the backend.** Every resolver and Rovo action checks the role before it returns data. The UI only hides what the backend already refused.
- **Anonymity by construction.** No DTO, log or screen carries the identifier of a peer reviewer. The `Peer A/B/C` labels are shuffled with a cryptographic generator. In a peer's answers, only the number of evidence items is shown, because a specific link could give the author away.
- **What reaches the LLM.** For evidence, it gets the question and the titles of the reviewee's work from the period, with names redacted, and it can only answer with references to those items. For summaries, it gets the answers without reviewer identities. For drafted questions, it gets only HR's text and the existing competencies, never people or answers. Logs carry codes, not prompts or outputs.

---

## Responsible AI

Performance reviews affect people's pay and careers, so AI is limited on purpose.

- **People decide, AI helps.** Forge LLM and the Rovo agent suggest evidence, draft questions and summarize. Ratings always come from people.
- **No ranking, no scoring.** The agent's instructions forbid ratings, rankings and comparing people, and the backend checks every AI answer before anyone sees it.
- **No names in the prompts.** Names are removed before anything is sent to the model, and the model can only point to items the graph returned.
- **It reads work, not people.** For evidence, only the titles of the reviewee's work in the period are used, and nothing about the reviewer's identity reaches the model.
- **No external AI.** The model runs on Forge LLM inside Atlassian, so review data never leaves the platform.
- **Humans stay in the loop.** Reviewers accept or reject every evidence suggestion, and HR accepts, rejects or edits every drafted question.

---

## Install it on your site

Requirements on the Atlassian site:

- Jira Cloud. Rovo must be enabled to use the agent and the "by Rovo" features.
- A site admin to approve the install. The app asks for read-only scopes on Jira, the Teamwork Graph (users, teams, goals, issues, comments, pages, projects, pull requests, Loom) and app storage. The full list is in [`manifest.yml`](manifest.yml).

Steps:

1. Open the **[install link](https://developer.atlassian.com/console/install/1f268f39-6016-4638-980c-43199e10b367?signature=AYABeL2Lxw6A9QS0QcF2DAWqNOwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBioJyrIyaqEQ6g8HYStlP0QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDFKcMsLLNQP2t0X8EwIBEIA7YinYpz2UPy9xs1GDg3fZZa67SjwUL%2FhDar2ebNpm729M7B2P3S7tAdbdwlhhrsfiM%2FkROwbnq2BZtxIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHjT7RMF6KgNdhVOd8%2BtjsuAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM4dyFcnoWbXPBlAm2AgEQgDs0c9uaAQnfoVhkWczbbVwIr92EUHAWvy9%2BDZrkpX4yZFW8uHefIzbYnqwQfl3KXcJiBhpT%2FcfkRZyA5wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAYFYp%2F9HKLCrLTSr00ebokgAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAytolOWugmnyF3J7EECARCAO%2BoRuP1nN%2BrLihhfOtv35QSl3fr4rzSk9s4Smy9PtOjIlO%2BTXDQUj8vg%2BYp3LkOWPd%2F364MYrVoKiovUAgAAAAAMAAAQAAAAAAAAAAAAAAAAAKXfSgnPhaEgzjqLQ149WHz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADItsvnp6unocftZXiEoD0XI9cRp3czviYAtj4nv0rOs3hbjmOdiJF0VvLGUOydqmC5miBHRJIF5EUSBONArdbiedB4%3D&product=jira&product=confluence)** (`production` environment), choose your site and install it in **Jira**. The link also lists **Confluence**; the app's screens live in Jira.
2. Open **Fairview** from the Atlassian app switcher. The URL looks like `https://<site>.atlassian.net/apps/<installation-id>`.
3. As a Jira administrator, go to `Settings` and choose who the **HR admins** are. By default, it's everyone with the Jira administrator permission.

If Fairview shows `Fairview can't reach Jira`, the app is not installed in Jira on that site. Ask a site admin to install it there.

---

## Try it in five minutes

The fastest way to see everything without setting anything up is the built-in sample data:

1. As an HR admin, go to `Settings` → **Sample data** → `Add sample data` (it takes about 10 seconds). This creates four Closed reviews and one Open review from the people and the real Jira work on your site. Ratings and comments are made up and every review is labelled `Sample`. Sample data is kept out of other people's results. `Remove sample data` deletes all of it.
2. `Insights`: compare the closed reviews (trends, gaps, themes, heatmap, calibration).
3. `Performance reviews` → a closed `Sample` review → `Insights` tab → `Ratings by user` → `View answers`: see `Peer A/B/C` and the _Summary by Rovo_.
4. `Pending reviews`: answer your tasks in the Open review. Try rating a peer 5 without evidence, then pick one from _Suggested by Rovo_.
5. `Performance reviews` → `New performance review`: go through the wizard, ask Rovo to draft questions in the Questions step, and check the proposed peers and their reasons in `People`.
6. In Rovo chat, open the **Fairview** agent and use its conversation starters.

For a full end-to-end run with real people (create → assign → launch → answer → close → insights → agent), follow the script in [`docs/DEMO.md`](docs/DEMO.md).

---

## For Codegeist judges

| What to look at                                      | Why it matters                                                                                                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Teamwork Graph** (Best Teamwork Graph integration) | It is the core of the app. Teams, peer assignment and evidence from five products all come from the graph. See [The Teamwork Graph at the core](#the-teamwork-graph-at-the-core)                       |
| **Rovo agent** (Best Agents)                         | Three actions that bring evidence, summaries and themes into Rovo chat, with permissions checked in the backend and guardrails that forbid ratings and rankings. See [The Rovo agent](#the-rovo-agent) |
| **Forge LLM**                                        | Picks evidence, summarizes and drafts questions, and the backend checks every answer before anyone sees it. See [Forge LLM](#forge-llm-reading-the-evidence)                                           |
| **Engineering**                                      | Hexagonal backend, 1,500+ tests and no egress. The technical detail is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)                                                                               |

The quickest path: install the app, go to `Settings` → `Add sample data`, open a peer review in `Pending reviews` to see the Teamwork Graph evidence, then look at `Insights` and the Rovo agent.

---

## Challenges and lessons learnt

**Challenges we ran into**

1. **How much proof is enough?** Evidence on every answer would have killed completion and invited "attach anything to pass". It is mandatory only for extreme peer ratings (1 or 5), optional elsewhere, and Rovo does the searching so attaching proof takes one click.
2. **Which work falls within the period?** The graph exposes when a work item was created and resolved, not when it was updated, and on our site creation dates seemed to reflect indexing. The rule is now visible in the app: a work item counts if it was created or resolved in the period, or if the person commented on it in that period.
3. **One-click evidence without overloading the graph.** Querying question by question hit the rate limit and Forge's 25 seconds per call. We read a person's activity once per reviewer and period, cache it for 15 minutes (2 if a source failed), narrow it to 40 candidates without AI and let Forge LLM pick the best 5.

**What we are proud of**

- **Insights that inform without judging:** no leaderboard, no red or green in charts, and scores always come from people.
- **Anonymity in every layer:** an architecture rule, not a UI option. No response, log or Rovo action carries the author's identifier.
- **Everything inside Atlassian:** Forge SQL, Forge LLM, Forge queues, Rovo and the Teamwork Graph, with no external service.

**What we learned**

1. The best form field is the one you don't need: the graph already knows who works with whom.
2. Before designing on top of the graph, check what is in it. There is no reports-to relationship, predefined queries only return the user's own teams (so we wrote a persisted Cypher query), and the graph is always read on behalf of a user, so sample data cannot be created at install time.
3. Design for Forge's limits from day one: grouped queries to avoid `CONNECTION_QUEUE_LIMIT_REACHED`, queues for work that exceeds 25 seconds, and checking the products the Rovo agent can see.

The full write-up is in the public [Challenges / Lessons learnt](https://one-atlas-aklz.atlassian.net/wiki/spaces/Fairview/pages/7569412/Challenges+Lessons+learnt) page.

---

## What's next

Today a review ends with a report. Next, we want what happens after it to be just as strong.

- **Growth plans where the work happens.** After each cycle, Fairview suggests growth areas, the person and their manager agree on a few goals, and those become Atlassian Goals or Jira work items. The next cycle shows whether each goal moved.
- **Smarter 1:1s for managers.** A short Rovo brief before each 1:1 with recent strengths backed by work, growth areas, the plan's progress and talking points. A help, never a judgment.
- **Less setup, thanks to the graph.** Automatic managers once the graph exposes who reports to whom, sample data at install time once apps can act on behalf of a user, and evidence closer to the period if the graph shares when work was last updated.
- **Rules that fit each company.** HR adjusts the fairness rules within safe limits, such as which ratings need evidence, and adds more evidence sources.

---

## Brand and logo

<p align="center">
  <img src="assets/logo/fairview-symbol.svg" alt="Fairview symbol" width="72">
</p>

Every shape stands for part of a review. The **three arcs** are the three peers: same length and weight because every voice counts the same, separated because they answer independently and anonymously, and read as one circle, a 360° view. They run in three tones of teal, clockwise, like a progress indicator: a review is a step in someone's growth, not a verdict. The **amber center** is the person being reviewed, and it never touches the arcs. Violet is used only for Rovo and is deliberately not in the logo, because the AI never rates anyone.

| Color                                      | HEX                               | Role                                                          |
| ------------------------------------------ | --------------------------------- | ------------------------------------------------------------- |
| **Ink**                                    | `#172038`                         | Text and wordmark                                             |
| **Teal 300 / Fair Teal / Teal 700**        | `#7FD1C9` / `#109A90` / `#0B7A74` | Peers: the three arcs, peer data in charts, buttons and links |
| **Self Amber** (text: Amber 700 `#9A5A00`) | `#F4A62A`                         | The person and their self-review                              |
| **Rovo Violet**                            | `#6B5BD2`                         | AI content only                                               |
| **Mist**                                   | `#F4F7F8`                         | Backgrounds                                                   |

Rules: amber is never a warning color, violet is never for buttons or user data, and status colors come from the Atlassian Design System. Typography: Outfit SemiBold lowercase for the wordmark, the Atlassian Design System font inside the app. Logo files are in [`assets/logo/`](assets/logo/); the full brand guide is in the Definition space (_Brand identity and logo_).

---

## Develop

### Requirements

- **Node 24 LTS** (`nvm use 24`). Node 25 isn't supported by the Forge CLI.
- **Forge CLI**, installed globally or through the devDependency (`npx forge`), and logged in with `forge login` using an Atlassian API token.
- A Jira Cloud site for development where you are an admin (for example a [developer site](https://developer.atlassian.com/platform/forge/getting-started/#get-a-cloud-developer-site)).

### Setup

```bash
nvm use 24
npm install                             # backend and tooling
npm --prefix static/frontend install    # Custom UI (React, ADS, Vite)
npm --prefix static/shell install       # UI Kit menu of global:ui
```

The app is already registered: `app.id` in `manifest.yml` is real. **Never edit it or copy it from another app.** To work on your own copy, run `forge register` (see [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md)).

### Validate

```bash
npm run validate   # typecheck + ESLint + Jest (backend), typecheck + build (frontend), typecheck (shell)
forge lint         # manifest, scopes and egress
```

Both must pass before a task counts as done.

### Deploy and run

```bash
npm run build:frontend                       # Forge serves static/frontend/build
forge deploy -e <environment>                # this project uses david-dev for development
forge install --product jira -e <environment>   # first time only
forge tunnel -e <environment>                # hot reload and backend logs (Chrome/Firefox)
forge logs -e <environment> -f fairview-resolver -n 20
```

If you change `permissions`, `external` or the manifest modules, deploy again and upgrade the installation: `forge install --upgrade --product jira -e <environment>`.

To work on the UI without Forge: `npm --prefix static/frontend run dev`. Calls to the backend need the tunnel or a deployed app.

### Scripts

| Script                            | What it does                                               |
| --------------------------------- | ---------------------------------------------------------- |
| `npm run validate`                | Full validation of backend, frontend and shell (see above) |
| `npm run typecheck`               | `tsc --noEmit` in strict mode (backend)                    |
| `npm run lint` / `lint:fix`       | ESLint flat config for TS/TSX and React hooks              |
| `npm test`                        | Jest with ts-jest (`--runInBand`)                          |
| `npm run build:frontend`          | Vite build into `static/frontend/build`                    |
| `npm run lint:forge`              | `forge lint`                                               |
| `npm run format` / `format:check` | Prettier                                                   |

Troubleshooting for the CLI, the manifest and deployment is in [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md#8-troubleshooting).

### Working with AI agents

The mandatory rules for any change are in [`AGENTS.md`](AGENTS.md). The most common ones are summarized in [`CLAUDE.md`](CLAUDE.md): anonymity, calculations in the backend, permissions in resolvers, no per-item SQL queries, `cssMap` in the same file, and checking the UI in the browser. Work goes slice by slice ([`docs/SLICES.md`](docs/SLICES.md)). Claude Code subagents (`architect`, `domain-impl`, `ui-impl`, `reviewer`, `security`) and hooks are in `.claude/`. The `atlassian`, `ads` and `forge` MCP servers are configured in `opencode.json`.

---

## Project layout

```text
.
├── manifest.yml            # Forge modules, scopes and resources
├── src/                    # backend (Forge functions)
│   ├── app/resolvers.ts    # single resolver entry point for the UI
│   ├── <entity>/domain     # entities, ports, services/<useCase>.ts
│   ├── <entity>/infrastructure  # Forge SQL, Teamwork Graph, Jira, LLM adapters
│   ├── <entity>/resolvers  # thin resolvers, Rovo actions, triggers, consumers
│   └── shared/             # types shared with the UI, SQL migrations, Result, logging
├── static/
│   ├── frontend/           # Custom UI (own package.json)
│   ├── shell/              # UI Kit shell of global:ui (native menu)
│   └── icons/              # app and agent icon
├── docs/                   # specification, decisions, slices, demo
├── AGENTS.md               # mandatory rules for agents
└── CLAUDE.md               # Claude Code instructions
```

---

## Project in numbers

Measured on 2026-12-16.

| Metric                                                            | Value                                                                                   |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Backend tests (Jest)                                              | 1,528 tests in 154 suites, all passing                                                  |
| TypeScript, backend (`src`, without tests)                        | ~17,900 lines                                                                           |
| TypeScript, UI (`static/frontend`, `static/shell`, without tests) | ~13,600 lines                                                                           |
| Business entities (hexagonal modules)                             | 10                                                                                      |
| Rovo actions                                                      | 5                                                                                       |
| Forge modules                                                     | `global:ui`, `sql`, `rovo:agent`, `action` ×3, `llm`, `consumer`, `scheduledTrigger` ×2 |
| External egress                                                   | None                                                                                    |

---

## Documentation

| Document                                         | Contents                                                       |
| ------------------------------------------------ | -------------------------------------------------------------- |
| [`docs/SPECIFICATION.md`](docs/SPECIFICATION.md) | Original design and contracts                                  |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)   | Layers, modules, queries per invocation                        |
| [`docs/DECISIONS.md`](docs/DECISIONS.md)         | Decisions (D-xx) and where the app departs from the Definition |
| [`docs/SLICES.md`](docs/SLICES.md)               | Vertical slices and acceptance criteria                        |
| [`docs/PENDING.md`](docs/PENDING.md)             | What is left                                                   |
| [`docs/DEMO.md`](docs/DEMO.md)                   | How to access the app, verification and video script           |
| [`docs/BOOTSTRAP.md`](docs/BOOTSTRAP.md)         | Environment setup and troubleshooting                          |

Public write-up for Codegeist (Confluence): [Fairview](https://one-atlas-aklz.atlassian.net/wiki/spaces/Fairview/overview) with _How it works_, _How to test it_, _How we built it_, _Challenges / Lessons learnt_ and _What's next_.

---

## Status

Every slice is implemented and deployed: FV-0 to FV-6 (MVP), FV-8 _My results_ and the answers page, FV-9 _Insights across periods_, and FV-10 _questions drafted by Rovo_. FV-7 (demo packaging) is in progress: sample data and the install link are done, and the video is being finished. The production install has been checked on a clean site.

What is still being checked on real sites is in [`docs/PENDING.md`](docs/PENDING.md).

---

## Known limits

- No email invitations or reminders.
- The manager is chosen by hand, not read from an org chart.
- The heatmap uses Jira projects only, not clients.
- In Jira, the Teamwork Graph exposes the creation and resolution dates of a work item, not its update date. A work item that was only updated during the period is not suggested as evidence.
- Out of scope: manager rating and final calibration, named rankings, multiple templates, multiple languages, exports.
- The Teamwork Graph reads as the user, so sample data cannot be created on install, only from `Settings`.

---

## License

Copyright © 2026 the Fairview authors ([AUTHORS](AUTHORS)). All rights reserved. The code may be viewed, installed and run to evaluate it, including in Codegeist 2026; any other use needs the authors' written permission. See [LICENSE](LICENSE).
