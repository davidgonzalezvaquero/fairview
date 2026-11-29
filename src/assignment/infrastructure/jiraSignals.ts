import api, { route } from '@forge/api';
import { assertAccountId, mapWithLimit, SIGNAL_LIMITS, type Period } from './signalQuery';

interface UserRef {
  readonly accountId?: string;
}

interface SearchPage {
  readonly issues?: readonly {
    readonly key: string;
    readonly fields?: { readonly assignee?: UserRef | null; readonly reporter?: UserRef | null };
  }[];
  readonly nextPageToken?: string;
}

interface CommentPage {
  readonly comments?: readonly { readonly author?: UserRef; readonly created?: string }[];
}

export interface IssueActivity {
  /** Assignee and reporter that belong to the requested users. */
  readonly participants: readonly string[];
  /** Authors of the comments created inside the period. */
  readonly commentAuthors: readonly string[];
}

interface FoundIssue {
  readonly key: string;
  readonly participants: readonly string[];
}

const searchIssues = async (
  userIds: readonly string[],
  period: Period,
): Promise<readonly FoundIssue[]> => {
  const users = userIds.map((id) => `"${assertAccountId(id)}"`).join(', ');
  const jql =
    `(assignee in (${users}) OR reporter in (${users}))` +
    ` AND created < "${period.toExclusive}" AND updated >= "${period.from}" ORDER BY updated DESC`;
  const wanted = new Set(userIds);
  const found: FoundIssue[] = [];
  let nextPageToken: string | undefined;

  for (let page = 0; page < SIGNAL_LIMITS.searchPages; page += 1) {
    const response = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql,
        fields: ['assignee', 'reporter'],
        maxResults: SIGNAL_LIMITS.issuesPerPage,
        nextPageToken,
      }),
    });
    if (!response.ok) throw new Error(`Jira search failed with status ${response.status}`);
    const body = (await response.json()) as SearchPage;
    for (const issue of body.issues ?? []) {
      const participants = [
        issue.fields?.assignee?.accountId,
        issue.fields?.reporter?.accountId,
      ].filter((id): id is string => id !== undefined && wanted.has(id));
      found.push({ key: issue.key, participants: [...new Set(participants)] });
    }
    nextPageToken = body.nextPageToken;
    if (!nextPageToken) break;
  }
  return found;
};

const listCommentAuthors = async (issueKey: string, period: Period): Promise<readonly string[]> => {
  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/issue/${issueKey}/comment?orderBy=-created&maxResults=${SIGNAL_LIMITS.commentsPerIssue}`,
      { headers: { Accept: 'application/json' } },
    );
  if (!response.ok) throw new Error(`Jira comments failed with status ${response.status}`);
  const body = (await response.json()) as CommentPage;
  return (body.comments ?? []).flatMap((comment) => {
    const day = comment.created?.slice(0, 10);
    const author = comment.author?.accountId;
    return author && day && day >= period.from && day <= period.to ? [author] : [];
  });
};

/**
 * Issues of the period where any of the users is assignee or reporter. Comments
 * are read only for the most recently updated ones, to bound the request count.
 *
 * TODO(D-10): move to Teamwork Graph once querying ANOTHER user's work is proven
 * on the site. The probe of 2026-11-29 only covered the current user, and
 * permission filtering or a missing scope returns an empty list, not an error.
 * `jiraWorkItemComments` is verified, but needs work item ARIs from those same
 * queries. See docs/DECISIONS.md.
 */
export const loadIssueActivity = async (
  userIds: readonly string[],
  period: Period,
): Promise<readonly IssueActivity[]> => {
  const issues = await searchIssues(userIds, period);
  const commented = await mapWithLimit(issues.slice(0, SIGNAL_LIMITS.issuesWithComments), (issue) =>
    listCommentAuthors(issue.key, period),
  );
  return issues.map((issue, index) => ({
    participants: issue.participants,
    commentAuthors: commented[index] ?? [],
  }));
};
