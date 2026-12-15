# Spike D-08b: PRs, Goals and Forge LLM from a resolver (consulted 2026-11-29). [V]=verified in docs/package, [S]=assumption
D=https://developer.atlassian.com/platform · CQ=D/teamwork-graph/curated-queries/ · SC=D/teamwork-graph/scopes/ · OT=D/teamwork-graph/api-reference/object-types/{ExternalPullRequest,AtlassianGoal,AtlassianGoalUpdate}/
None of this has been tested against a site. The TWG API is in Forge **Preview** [V D/forge/call-the-teamwork-graph-api/].

## (a) Bitbucket pull requests
**Recommended: Teamwork Graph, curated query `atlassianUserPullRequests`.** Bitbucket REST from the Jira app: **not viable** (inference [S] from the following).
- Multi-product only Jira + Confluence [V D/forge/app-compatibility/]; Bitbucket appears only in the "Global Apps" EAP. There is no documented way to use `requestBitbucket` from a Jira installation.
- REST (discarded): `GET /2.0/workspaces/{ws}/pullrequests/{user}`, `read:pullrequest:bitbucket`, authored PRs only and per workspace [V api.bitbucket.org/swagger.json].
- Jira dev info: the documented GETs are per repository/properties, for provider apps; it does not list PRs per user [V D/../cloud/jira/software/rest/api-group-development-information/]. `/rest/dev-status` is internal [S]: do not use.
- User mapping: none of its own; `userId` = `ari:cloud:identity::user/<accountId>` [V CQ: ARI]. Requires Bitbucket connected to the site/org and the Atlassian account linked [S].
- Scopes: `read:graph:pull-request:external` [V SC] + `read:graph:user:atlassian` (already present). Covers PRs from any connected tool [V SC]; filter by `provider` if Bitbucket only.
- Installation: no module or second product; new scope = major version, admin consent and `forge install --upgrade` [S].
```ts
const Q = `query Fairview_UserPRs($userId: ID!, $since: String, $after: String) {
  atlassianUserPullRequests(userId: $userId, since: $since, first: 25, after: $after) {
    edges { node { ... on ExternalPullRequest { id title url status createdAt lastUpdatedAt provider { name } } } }
    pageInfo { hasNextPage endCursor } } }`;
await api.asUser().requestTeamworkGraph(Q, { userId, since: 'P120D', after }, undefined, undefined);
```
- Fields [V OT]: `createdAt`, `lastUpdatedAt`, `status` (OPEN, MERGED, DECLINED, DRAFT, UNKNOWN), `url`, `author`. **There is no `mergedAt`**: "merged in the period" = MERGED and `lastUpdatedAt` within it (approximation).
- Period: `since` is an ISO-8601 duration relative to now, with no `to` [V CQ]; use it only to bound the query (omit it if `from` is in the future) and filter in the domain: `createdAt` or `lastUpdatedAt` in from..to (whole `to` day). A PR touched after `to` and created before `from` is lost (safe for the rule).
- Limits: 25 per page, order undocumented [V CQ]; bound the pages. `roles` includes created or reviewed, values undocumented [V CQ]: introspect or filter by `author`.

## (b) Goals
**Recommended: `atlassianUserGoalsAndProjects` + `atlassianGoalUpdates` per goal.** Viable and filterable by date.
- Dates [V OT]: goal `createdAt`, `updatedAt`, `url`, `name`, `owner`; goal update `createdAt`, `editedAt`, `summary`, `newState`, `updateType` (USER/SYSTEM), `creator`, `url`.
- Rule [S, proposal]: include if `goal.createdAt` is in the period or there is an update with `createdAt` in the period. The evidence links to the update (or to the goal). Do not use `updatedAt` alone (it only holds the last change).
- Scopes: `read:graph:goal:atlassian` (already present) + `read:graph:goal-update:atlassian` [V SC]. A missing scope = empty result with no error [V SC]. The curated query mixes projects: if it comes back empty, try `read:graph:project:atlassian` [S].
```graphql
query Fairview_GoalUpdates($goalId: ID!) { atlassianGoalUpdates(goalId: $goalId, first: 25) {
  edges { node { ... on AtlassianGoalUpdate { id createdAt summary url updateType } } } pageInfo { hasNextPage endCursor } } }
# list: add `... on AtlassianGoal { id name url createdAt }` to the current query in goalSignals.ts
```
- Limits: no period filter; N+1 (one query per goal): max. ~10 goals with concurrency. Updates are ordered from newest to oldest [V CQ]: stop once past `from`. Without `roles` it includes viewed or favorited goals [V CQ]; filter by `owner`/`creator` or find the values by introspection.
- Goals GraphQL (`goals_search`, has `creationDate`/`latestUpdateDate`): **not viable in Forge**; the manifest rejects `read:goal:townsquare` (ECO-1420) [V, staff 2026-04: community.developer.atlassian.com/t/99548].

## (c) `chat()` from `@forge/llm` in a resolver
**Yes, with a time budget and a fallback** [S: the docs say "Forge runtime functions", they do not name resolvers D/forge/runtime-reference/forge-llms-api-reference/].
- `@forge/llm` version **1.1.0** (latest), depends on `@forge/api ^8.5.1` [V npm]. Manifest: `modules.llm: [{ key, model: [claude] }]`, once; major version [V D/forge/manifest-reference/modules/llm/]. No documented scope [S]; confirm with `forge lint`.
```ts
import { chat } from '@forge/llm';
const res = await chat({ model: 'claude-haiku-5-5', max_completion_tokens: 600, messages: [
  { role: 'system', content: SYSTEM }, { role: 'user', content: JSON.stringify(candidates) } ] });
const c = res.choices[0]?.message.content; // string | { type: 'text'; text: string }[]
```
- Response [V types 1.1.0]: `{ choices: [{ finish_reason, index?, message: { role, content, tool_calls? } }], usage?: { input_tokens, output_tokens, total_tokens } }`. No structured output: ask for JSON, validate and accept only candidate ids.
- Latency: **no official figure**. Estimate [S]: Haiku 3-8 s, Sonnet 5-20 s with ~600 tokens. Measure in dev.
- Resolver timeout 25 s (spike-d08), shared with the 4 sources. The SDK exposes no timeout or abort [V package]: `Promise.race` ~10 s and return the deterministic order. Sources in parallel, each with its own limit.
- If it does not fit: Async events (consumer up to 900 s) + polling or Realtime [V D/forge/llm-long-running-process-with-forge-realtime/].
- Limits: 100 req/min and 500k tokens/min per model and installation [V D/forge/limits-llm/].

## Test in dev before closing D-08
Bitbucket PRs visible in TWG; values of `roles`; goals/updates with real data and `asUser` (only what is visible to the person querying); error shapes; p95 latency. The 2027 demo period is still in the future: it will return empty with real data.
