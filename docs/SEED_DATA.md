# Demo seed data (D-07)

> Agreed plan to verify FV-1 on `one-atlas-aklz`. **Team already created and verified in Teamwork Graph (2026-11-27); the persisted manager query is still pending.** Registering persisted queries requires a site administrator (UI or authenticated REST). No users, teams or relationships are invented.

## Users

Extracted from the graph and the site directory (2026-11-27):

| Name | `accountId` | Role in the demo |
| --- | --- | --- |
| David González Vaquero | `557058:f2b6ac2a-6b14-446d-b882-b27f35d2262e` | HR admin (`administrators` group) and participant |
| Alvaro Aranda Jiménez | `557058:f65c0e7e-29b8-4353-a08c-9bdc81cc0f17` | Development Manager / participant |
| Elena Bastida Alcain | `712020:9b3652b0-3000-43e5-b171-77e4e642b708` | Participant |
| Cassi Owens | `60ad32ec411c2200684cd355` | Participant |
| Alana Grant | `60ad2d2a06bf0c006a42fa84` | Participant |
| Max Taylor | `60ad3708411c2200684d57fd` | Participant |

## Team created (D-06)

- **Name:** `Fairview Demo Team`
- **ARI:** `ari:cloud:identity::team/a8a6cda8-7ac3-40ce-9336-9afdae188daa`
- **Type:** Jira Team (`AtlassianTeam` in Teamwork Graph), not a Jira group.
- **Members:** the six users in the table above.
- **Why six:** with 6 members each person has 5 candidates; excluding themselves and their manager leaves enough to assign 3 peers without exceeding the limit of 3 reviews per reviewer.
- **Verified (2026-11-27):** the team's `getGraphContext` returns 6 `atlassian_user_is_in_atlassian_team` relationships with the six `accountId`s above; the current user also has `atlassian_user_is_in_atlassian_team` towards this team. Therefore `listTeamsForUser` and `listTeamMembers` should return it on the full page.

### How to check it in the app

The app uses the `global:ui` module (`manifest.yml`, D-20). It opens from the Atlassian app switcher (**Fairview**) or by URL:

```text
https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75
```

FV-0 is only the skeleton (title, tagline and role-based menu). To see the team in FV-1: **Reviews → + Create review → Details → Next → People**. `Fairview Demo Team` should appear with 6 members.

## Manager (D-04)

`getPeopleInfo({ manager: true })` returns `null` for all the users above: the site has no reporting relationships loaded in the graph. Until they are loaded, the `Manager` column will stay empty **even after the persisted query is registered**. That is consistent with D-04: no manager is invented.

## Demo review period

> Pending change (2026-11-28): Jan–Mar 2027 is after the delivery date and would give signals at 0. Use a period with real content (proposal: `2026-10-01`..`2026-12-31`) after checking its dates, and adjust the window. The table below is obsolete.

| Field | Value |
| --- | --- |
| `periodFrom` | `2027-01-01` |
| `periodTo` | `2027-03-31` |
| `windowOpens` | `2027-04-01` |
| `windowCloses` | `2027-04-15` |

## Persisted manager query (D-04)

> Obsolete (2026-11-28): do not register this query; see D-04 in [`DECISIONS.md`](DECISIONS.md).

Register it as a contributor of the app `ari:cloud:ecosystem::app/1f268f39-6016-4638-980c-43199e10b367` in TWG Labs → *Saved queries*, or via:

```http
POST https://one-atlas-aklz.atlassian.net/gateway/api/twg/cypher-queries
Content-Type: application/json
Authorization: Bearer <administrator token>
```

```json
{
  "appId": "ari:cloud:ecosystem::app/1f268f39-6016-4638-980c-43199e10b367",
  "name": "fairview-user-manager-reports-to",
  "cypher": "MATCH (user:AtlassianUser {ari: $userAri})-[:REPORTS_TO_RELATIONSHIP]->(manager:AtlassianUser) RETURN manager",
  "paramsSchema": [
    { "name": "userAri", "type": "ARI", "required": true }
  ]
}
```

**Important:** the exact name of the `reports-to` relationship does not appear in the Teamwork Graph documentation (only canonical relationships such as `atlassian_user_is_in_atlassian_team`). Confirm the real name in TWG Labs before replacing `REPORTS_TO_RELATIONSHIP`; do not guess it. After registering, wait about 1 minute for it to propagate and update `MANAGER_QUERY_KEY` in `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` if the returned `queryKey` differs from the current literal.

The resolver uses `customQuery(queryKey: $queryKey, queryParams: { userAri: <ARI> })` and reads `columns[0].value.data` as an `AtlassianUser`, so `RETURN manager` fits the current contract.

## Evidence for later slices

The `EDD`, `MC`, `LEO`, `SALES` and `CID` projects are already indexed in the graph with work items, pages and goals, so no new content needs to be created for FV-1. D-07 stays open until FV-7, where the concrete dates and evidence combinations will be decided.
