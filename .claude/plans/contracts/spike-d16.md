# Spike D-16 (P0 of W10): result in `david-dev` (2026-11-30)

Temporary probe in a copy of `f901d8d`, not committed. It only logged counts, timings and project keys.

| Test | Result |
|---|---|
| `asApp` `/rest/api/3/user/bulk` | 6 of 6 with `displayName` |
| `asApp` period JQL | The same 7 projects and 72 issues as `asUser` |
| D-13 JQL versus overlapping (`created` <= end, `updated` >= start) | Same result with the current data; D-13 is kept |
| `chat()` in consumer | OK, ~1.2 s |
| `push` from resolver | OK |
| `push` from `scheduledTrigger` | OK (11:00 UTC; the consumer processed it) |
| Retry | Returning `InvocationError` broke the runtime (`TypeError ERR_INVALID_ARG_TYPE`); the retry arrived as `FUNCTION_ERROR_HOSTED_APP_CODE` after ~12-30 s |

**Consequences:** `appRedactionNameReader` and `appProjectMembershipReader` can be written. For retries, proposal (unconfirmed): the consumer throws and stops at `retryContext.retryCount` >= 2.

## Failure found while testing (in `HEAD` code; the probe does not touch those paths)

`getReview` and `getMyAssignments` fail: the `Fairview_ListTeamMembers` query (`asUser().requestTeamworkGraph`) returns HTTP 200 with `User is not permitted to query this organization` and a non-null error on `/graphStore/cypherQueryV2`.

- Community reports (unofficial): intermittent failures and, in another case, resolved by authorizing the site once in the Teamwork Graph query builder.
- Confirmed to be intermittent: the same query worked and failed 4 s apart.
- Accepted by the user (2026-11-30): stored participant names are read through the Jira REST API (`jiraUserNameReader`, `asUser`) and the Teamwork Graph queries retry that error (`sendWithRetry`). Tested in `david-dev` (version 11.3.0): the user saw the pages render fine and the logs of the visit have no errors.
- **For R3:** Insights `names` is `participantNameReader` (already via REST). `teamworkGraphTeamNameReader` still uses Teamwork Graph: if it fails, Insights must not fall over entirely.
