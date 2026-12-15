# Spike S1 / D-10: collaboration signals and manager without manual steps

Consulted 2026-11-28. [V] = read in docs; [C] = community, unofficial; [S] = unverified assumption. TWG API in **Forge Preview** (changes with 1 month's notice) [V][1].

## Recommendation
**Signals: plan B, REST/CQL with `api.asUser()` per period; goals with curated TWG queries. Manager: leave it unresolved and reopen D-04.** No registration or install trigger (only the scope consent).

## Options
- (a) TWG curated queries: no registration [V][3]. There are `atlassianUserAssigned/ReportedJiraWorkItems`, `jiraWorkItemComments(since)`, `confluencePageContributors`, `atlassianUserGoalsAndProjects`, `jiraWorkItemGoals`. 25 per page; `since` is a relative duration, not `from..to`; no curated query for manager or co-editing [V][3]. Date/author fields undocumented.
- (b) Register in `avi:forge:installed:app`: **discarded**. It requires the identity of a contributor user of the app (`NOT_CONTRIBUTOR`) [V][2]; `requestTeamworkGraph` does not support `asApp` [V][4]. That a trigger cannot meet this is an inference [S].
- (c) Manifest: I found no documented support [S: absence, not proof].
- (d) REST: filters `from..to`. Chosen.
- (e) Alternative to validate: the developer registers once; the query belongs to the `appId` and the caller's installation is checked [V][2]. Whether the same `queryKey` works on other sites is **not documented** [S]. If it does, it satisfies D-10.

## Calculation (reviewer = R, candidate = C)
| Signal | Source | Detail |
|---|---|---|
| workItems (x3) | `POST /rest/api/3/search/jql` | `(assignee = X OR reporter = X) AND created <= to AND updated >= from`; joint participation per issue [S: definition] |
| comments (x1) | `GET /rest/api/3/issue/{key}/comment` [S] | C's comments on R's issues and vice versa; filter `created` in the backend |
| pages (x2) | `GET /wiki/rest/api/search` [V][7] | `type = page AND contributor = "X" AND created <= "to" AND lastmodified >= "from"`; intersect R's and C's ids [V fields][8] |
| goals (x2) | TWG `atlassianUserGoalsAndProjects(userId, roles)` | intersection; **no period filter** [V][3]. Alternative: `jiraWorkItemGoals` over the period's issues |

`contributor` means X created or edited the page at some point, not that they did so within the period: it is an approximation. Likewise with `created/updated` in Jira.

## Scopes (add)
- `read:jira-work`: search and issue data [V][6]. Comment coverage is not confirmed in that description (there is a granular `read:comment:jira`) [S].
- `search:confluence`: CQL search (granular: `read:content-details:confluence`) [V][7].
- `read:graph:goal:atlassian` (+ `read:graph:issue:jira` if `jiraWorkItemGoals` is used) [V][9]. `read:graph:user:atlassian` is already present.
- A missing TWG scope = no error, empty result [V][9]. Changing scopes = major version and `forge install --upgrade` [C][10].

## Example
```ts
await api.asUser().requestJira(route`/rest/api/3/search/jql`, { method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ jql, fields: ['assignee', 'reporter'], maxResults: 100, nextPageToken }) });
await api.asUser().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=25`);
```

## Manager
- The relationship catalog **has no reports-to/manager between AtlassianUser** [V][5]. The Cypher in `SEED_DATA.md` uses a marker that does not match any listed relationship.
- The only documented route: `atlassian_user_is_external_worker` > `external_worker_fills_external_position` <`external_position_manages_external_position` (and back to the user) [V][5]. It needs a persisted query and HR data (a connector); the site has no reporting relationships (`SEED_DATA.md`).
- Current defect: `teamworkGraphTeamDirectory.ts` uses a name as the `queryKey`, but it is a UUID assigned on registration [V][2]; in addition the `catch` hides the error.

## Limits and risks
- Pagination and N calls per candidate/issue: bound candidates and pages; rate limits and resolver timeout not measured [S]. A rate limit in TWG can look like an empty result [C][10].
- `asUser`: only what the person who launches the assignment can see counts; the score can vary depending on who launches it.
- Demo period 2027-01-01..03-31: content created today falls outside it and the signals would give 0 (because of creation dates) [S].
- Persisted registration had a 502 (Nov 2026), reported as resolved [C][11]; it only worked with a browser session, not an API token [C][10].

## Unverified
Scope and shape of comments; real `maxResults`; goals fields and pagination; goals data on the site; (e) on another site; granular vs classic in the app. Pending decisions: D-10 (signal definitions, goals without a period), D-04 (manager).

## Sources (base https://developer.atlassian.com)
[1] /platform/forge/call-the-teamwork-graph-api/ · [2] /platform/teamwork-graph/persisted-cypher-queries/ · [3] /platform/teamwork-graph/curated-queries/
[4] /platform/forge/apis-reference/ui-api-bridge/requestTeamworkGraph/ · [5] /platform/teamwork-graph/api-reference/relationship-types/overview/
[6] /cloud/jira/platform/scopes-for-oauth-2-3LO-and-forge-apps/ · [7] /cloud/confluence/rest/v1/api-group-search/ · [8] /cloud/confluence/advanced-searching-using-cql/
[9] /platform/teamwork-graph/scopes/
[10] https://community.developer.atlassian.com/t/103629 · [11] https://community.developer.atlassian.com/t/103830
