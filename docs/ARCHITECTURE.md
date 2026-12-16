# Technical architecture

## Guiding principle

Hexagonal **in both backend and frontend**, with the backend organized by **business entity** and the services split by **use case**. The domain knows nothing about Forge, SQL, React or ADS. The adapters do. Dependencies always point towards the domain.

```text
UI (static/frontend/src/pages|features) ──► ports ◄── adapters (@forge/bridge)
        │
        └──► resolver (<entity>/resolvers) ──► use case (<entity>/domain/services/<useCase>)
                                                   │
                                                   └──► ports (<entity>/domain/ports) ◄── infra
```

## Backend

### Organization

The backend does **not** use `src/backend/...`. The first folder inside `src/` is a business entity:

```text
src/
├── shared/                 # cross-cutting: types, Result, SQL migration, health resolver
├── identity/               # current user and roles
├── review/                 # Review + Question
├── participant/            # Participant, manager and team
├── assignment/             # SELF/PEER assignments and collaboration signals
├── answer/                 # Answer and the 1–5 scale
├── evidence/               # Evidence and validation on 1/5 ratings
├── insight/                # aggregates, 3/3 and ≥3 thresholds, PersonSummary
└── rovo/                   # RovoGateway, prompts and actions
```

Inside each entity:

```text
src/<entity>/
├── domain/
│   ├── entities.ts         # pure entity types (re-export of `src/shared/types`)
│   ├── ports.ts            # contracts the entity needs
│   └── services/
│       └── <useCase>.ts    # one use case per file
├── infrastructure/         # adapters: SQL, Teamwork Graph, Rovo, identity
└── resolvers/              # one thin resolver per use case
```

| Layer          | Location                                | Responsibility                                                          | Forbidden                                             |
| -------------- | --------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| Domain         | `<entity>/domain`                       | Pure types, business rules, contracts                                   | Importing `@forge/*`, `@atlaskit/*`, React            |
| Use cases      | `<entity>/domain/services/<useCase>.ts` | One rule/use case per file                                              | Mixing entities or doing direct I/O                   |
| Infrastructure | `<entity>/infrastructure`               | Implement ports with Forge SQL, Atlassian APIs and Rovo                 | Containing business rules                             |
| Resolvers      | `<entity>/resolvers`                    | Validate payload, check permissions, call the use case, return `Result` | Computing averages, anonymizing, running SQL directly |
| Cross-cutting  | `src/shared`                            | DTOs, `Result`, SQL migration, `health` resolver                        | Rules of a specific entity                            |

Planned use case names (created when the slice is active): `createDraftReview.ts`, `assignPeers.ts`, `validateEvidence.ts`, `anonymizePeerAnswers.ts`, `aggregateReview.ts`, `closeReview.ts`.

### Initial ports

| Port                   | Entity       | Contract                                        |
| ---------------------- | ------------ | ----------------------------------------------- |
| `ReviewRepository`     | `review`     | `listReviews`, `getReview`, `saveDraft`         |
| `TeamworkGraphGateway` | `assignment` | `findCollaborators` with signals for the period |
| `RovoGateway`          | `rovo`       | `suggestEvidence`, `summarizePerson`            |
| `IdentityProvider`     | `identity`   | `getCurrentUser`                                |

### Resolver rules

```ts
resolver.define<Payload, Result<Response>>('name', async ({ payload, context }) => {
  // 1. reduce context to the necessary fields
  // 2. check permissions in the backend
  // 3. call a domain use case
  // 4. return ok(value) or err(code, message); never throw
});
```

The `health` resolver is cross-cutting and lives in `src/shared/resolvers/health.ts`.

## Forge SQL

One database per installation. The DDL is in `src/shared/infrastructure/sql` because it spans all entities. Tables that map the Definition's data model:

| Table              | PK                        | Main columns                                                                                                                               |
| ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `reviews`          | `id`                      | `name`, `status`, `period_from`, `period_to`, `window_opens`, `window_closes`, `team_ids` (JSON), `created_by`, `launched_at`, `closed_at` |
| `questions`        | `id`                      | `review_id`, `order_index` (model: `order`), `title`, `help_text`, `competency`, `scale_min`, `scale_max`                                  |
| `participants`     | `review_id`, `account_id` | `team_id`, `manager_account_id`                                                                                                            |
| `assignments`      | `id`                      | `review_id`, `reviewee_id`, `reviewer_id`, `type`, `peer_label`, `collaboration_score`, `reason`, `status`, `removed_at`                   |
| `answers`          | `id`                      | `assignment_id`, `question_id`, `rating`, `comment`, `updated_at`                                                                          |
| `evidence`         | `id`                      | `answer_id`, `type`, `external_id`, `title`, `url`, `suggested_by_rovo`                                                                    |
| `person_summaries` | `review_id`, `account_id` | `strengths`, `where_to_grow`, `context`, `generated_at`                                                                                    |

Constraints confirmed with the Forge MCP:

- No **foreign keys**; `JOIN`s rely on indexes, not constraints.
- One query per statement; ANSI SQL; avoid TiDB-specific features.
- Idempotent DDL and a single `migrationRunner`.
- Avoid `AUTO_INCREMENT`; use UUID or `BINARY(16)`.
- Dates as ISO-8601 `VARCHAR(40)` to simplify comparisons in the MVP.

Scopes and egress permissions are added with `tools.forge.get-api-required-scopes` and validated with `forge lint`.

### Queries per invocation

Forge SQL rejects an invocation that opens too many queries at once with `ForgeSQLError CONNECTION_QUEUE_LIMIT_REACHED`. The error was seen on 2026-12-02 in `listReviews` with few reviews. Neither the [API reference](https://developer.atlassian.com/platform/forge/storage-reference/sql-api/) nor the [errors](https://developer.atlassian.com/platform/forge/storage-reference/sql-handling-errors/) reference mentions that code or gives a maximum number of simultaneous connections. The [Forge SQL limits](https://developer.atlassian.com/platform/forge/limits-sql/) do set, among others, 150 DML requests per second and 62.5 s of total execution per minute.

Cause: `listReviews` built each summary with `Promise.all` and each summary launched 7 queries in parallel (people and 6 completeness counts). With N reviews that was 7×N simultaneous queries in a single invocation. In development, React StrictMode duplicates the call and worsens the peak.

Solution: `ReviewCountsRepository.countByReview(reviewIds)` (`src/review/infrastructure/sqlReviewCountsRepository.ts`) reads all the reviews with **2 grouped queries**, one after the other:

- `participants`: `COUNT(*)` by `review_id`.
- Active `assignments` (`removed_at IS NULL`): `COUNT(*)` by `review_id`, `type` and `status`.

The builder (`buildSummaries`) computes the totals and the percentage from there; a review with no rows counts 0. The detail of a review uses the same method with a single id.

Rule for any new read:

- Do not fire SQL queries per list item with `Promise.all`. Read the list with `WHERE ... IN (...)` and `GROUP BY`, and distribute the result in memory.
- Keep the number of queries in an invocation fixed, whatever the number of items. If that is not possible, run them serially or in small batches.
- Build the `IN` with one `?` per id and `bindParams(...ids)`; never by concatenating values.
- A `COUNT(*)` can come back as text: convert it with `Number()`.

Pending review under the same rule (same pattern of per-item queries in parallel): `src/rovo/domain/services/selectSuggestionTarget.ts` (one query per open review or pending assignment of the actor).

Resolved (2026-12-15): `src/rovo/resolvers/listVisibleReviews.ts` loads the Open and Closed reviews one after the other instead of all in parallel; each load still runs its own queries in parallel.

Resolved (2026-12-08, D-07 point 14): `loadCrossPeriodContext.ts` and `getMyResults.ts` read questions, participants, assignments, answers and evidence presence for all reviews with one `IN (...)` query per table (`listQuestionsByReviews`, `listParticipantsByReviews`, `loadReviewsData`), without a query per review.

## Frontend

The frontend is an independent project rooted at `static/frontend/`. It has its own `package.json`, `tsconfig.json` and `vite.config.ts`; Forge consumes `static/frontend/build`.

| Layer                | Location                                | Responsibility                                                      |
| -------------------- | --------------------------------------- | ------------------------------------------------------------------- |
| `app`                | `static/frontend/src/app`               | Composition root, providers, router, `App.tsx`                      |
| `pages`              | `static/frontend/src/pages`             | One page per route; composition only                                |
| `features`           | `static/frontend/src/features/<slice>`  | Components, hooks and use cases of a slice                          |
| `components`         | `static/frontend/src/components`        | Small, reusable components with no business state                   |
| `hooks`              | `static/frontend/src/hooks`             | Generic hooks (`useAsync`, `useDebouncedValue`)                     |
| `ports` / `adapters` | `static/frontend/src/ports`, `adapters` | Backend access contract and its implementation with `@forge/bridge` |
| `types`              | `static/frontend/src/types`             | Frontend view models                                                |

Shared DTOs are not duplicated: they are imported from `@shared/types`, an alias configured to `../../src/shared` in Vite and TypeScript.

Rules:

- One component = one responsibility; if it grows, extract hooks and subcomponents.
- Components receive props and callbacks; they do not call `invoke()` directly.
- Feature hooks use ports injected by `app`.
- ADS/Atlaskit for everything; tokens with `token()`; consult the ADS MCP before writing UI.
- Accessibility: ADS guidelines for buttons, forms, focus and contrast before closing a screen.

## Teamwork Graph

Every read runs as the current user. Errors are mapped in `src/shared/infrastructure/graphErrorCode.ts` and retried with `retryTeamworkGraph.ts`.

### Teams

A persisted Cypher query, `MATCH (team:AtlassianTeam) RETURN team`, run with `customQuery` (D-06). It lists every team the user can see. Members come from `atlassianTeamMembers`. Code: `src/participant/infrastructure/teamworkGraphTeamDirectory.ts`.

### Peer assignment signals

All of them are counted within the period under review (D-10).

| Signal                        | Relationship                                                               | Code                                                 |
| ----------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| Shared work items             | `atlassianUserAssignedJiraWorkItems`, `atlassianUserReportedJiraWorkItems` | `src/assignment/infrastructure/jiraSignals.ts`       |
| Comments on each other's work | `jiraWorkItemComments`                                                     | `src/assignment/infrastructure/jiraSignals.ts`       |
| Co-edited pages               | `atlassianUserWorkQuery`                                                   | `src/assignment/infrastructure/confluenceSignals.ts` |
| Shared goals                  | `atlassianUserGoalsAndProjects`                                            | `src/assignment/infrastructure/goalSignals.ts`       |

### Evidence sources

| Evidence type                | Relationship                                                                                       | Code                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Jira work items and comments | `atlassianUserAssignedJiraWorkItems`, `atlassianUserReportedJiraWorkItems`, `jiraWorkItemComments` | `src/rovo/infrastructure/jiraEvidenceSource.ts`, `jiraCommentActivity.ts` |
| Confluence pages             | `atlassianUserWorkQuery`                                                                           | `src/rovo/infrastructure/confluenceEvidenceSource.ts`                     |
| Bitbucket pull requests      | `atlassianUserPullRequests`                                                                        | `src/rovo/infrastructure/bitbucketEvidenceSource.ts`                      |
| Goals and goal updates       | `atlassianUserGoalsAndProjects`, `atlassianGoalUpdates`                                            | `src/rovo/infrastructure/goalEvidenceSource.ts`                           |
| Loom videos                  | `atlassianUserCreatedLoomVideos`, `atlassianUserLinkedLoomVideos`                                  | `src/rovo/infrastructure/loomEvidenceSource.ts`                           |

Evidence collection:

- The collection is read once for each reviewer, reviewee and period, and kept in the Forge SQL table `evidence_collection`: 15 minutes when complete, 2 minutes if a source failed, and not at all if every source failed (`sqlEvidenceCollectionCache.ts`).
- Search is lexical over title and description, with no LLM (`searchEvidence.ts`). `description` and `activityDates` never reach the client.
- Up to 40 items of the collection go to Forge LLM, which returns up to 5 references (`suggestEvidence.ts`). If it fails, the panel falls back to recent activity.
- In Jira, the graph only exposes the creation and resolution dates of a work item (D-08).

## Forge LLM

| Use             | Input                                                                                                  | Output check                                                 | Code                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Pick evidence   | Question and titles of up to 40 items, with names redacted                                             | Only `{ refs }` with known, unique references (up to 5)      | `src/rovo/domain/services/suggestEvidence.ts`, `guardrailRovoOutput.ts`           |
| Person summary  | Answers without reviewer identities. `Context` uses a separate call that gets only the project signals | Length-checked, names redacted                               | `src/rovo/domain/services/summarizePerson.ts`                                     |
| Comment themes  | Peer comments of a review                                                                              | Names redacted                                               | `src/rovo/domain/services/detectThemes.ts`                                        |
| Draft questions | HR's text and the existing competencies only                                                           | Questions that ask for ratings or compare people are dropped | `src/rovo/domain/services/suggestQuestions.ts`, `guardrailQuestionSuggestions.ts` |

Summaries run in the `fairview-summaries` queue (`consumer`), which is filled when a review closes. Logs carry codes, never prompts or outputs.

## Rovo

`rovo:agent` with a guardrails prompt in `manifest.yml`. The actions (`action` modules) will be added in FV-6 and will always go through `RovoGateway` in `src/rovo`. The agent has no automatic access to data from other apps: the app's compatibility must include the products whose data is needed.

## Runtime limits

| Element                              | Limit                          |
| ------------------------------------ | ------------------------------ |
| Resolver / UI module invocation      | 25 s                           |
| `consumer` / `scheduledTrigger`      | 55 s by default, up to 900 s   |
| `webtrigger`, `action`, `rovo:agent` | 55 s                           |
| Invocation payload                   | 5 MB                           |
| Frontend → backend `invoke()`        | request 500 KB / response 5 MB |

If an operation exceeds 25 s, it goes to an async consumer. A resolver that throws an exception leaves the UI in loading: return a `Result` with an error.
