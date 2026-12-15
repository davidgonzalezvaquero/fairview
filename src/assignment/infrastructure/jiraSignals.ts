import {
  isUser,
  listNodes,
  toUserAri,
  type GraphUserRef,
} from '../../shared/infrastructure/teamworkGraph';
import { DAY_MS, type Period } from '../../shared/infrastructure/queryPeriod';
import { mapWithLimit, SIGNAL_LIMITS } from './signalQuery';

const workItemsQuery = (operation: string, field: string): string => `
query ${operation}($userId: ID!, $after: String) {
  ${field}(userId: $userId, first: 25, after: $after) {
    edges { node { ... on JiraWorkItem { id createdAt resolvedAt } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

const LISTS = [
  ['Fairview_ListSignalAssignedItems', 'atlassianUserAssignedJiraWorkItems'],
  ['Fairview_ListSignalReportedItems', 'atlassianUserReportedJiraWorkItems'],
] as const;

// The comment text is never requested.
const COMMENTS_QUERY = `
query Fairview_ListSignalComments($issueId: ID!, $since: String!, $after: String) {
  jiraWorkItemComments(id: $issueId, since: $since, first: 25, after: $after) {
    edges {
      node { ... on JiraWorkItemComment { createdAt author { ... on AtlassianUser { id } } } }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface WorkItemNode {
  readonly id?: string | null;
  readonly createdAt?: string | null;
  readonly resolvedAt?: string | null;
}

interface CommentNode {
  readonly createdAt?: string | null;
  readonly author?: GraphUserRef | null;
}

export interface IssueActivity {
  /** Requested users that are assignee or reporter. */
  readonly participants: readonly string[];
  /** Requested users, once per comment they wrote inside the period. */
  readonly commentAuthors: readonly string[];
  /** Created or resolved inside the period. */
  readonly datedInPeriod: boolean;
}

interface FoundIssue {
  readonly id: string;
  readonly participants: Set<string>;
  readonly datedInPeriod: boolean;
  /** Latest of the creation and resolution dates. */
  readonly latest: string;
}

const isInPeriod = (date: string | null | undefined, period: Period): boolean => {
  const day = date?.slice(0, 10);
  return day !== undefined && day >= period.from && day <= period.to;
};

/** Assigned and reported work items of every user, once each. */
const listWorkItems = async (
  userIds: readonly string[],
  period: Period,
): Promise<readonly FoundIssue[]> => {
  const requests = userIds.flatMap((userId) =>
    LISTS.map(([operation, field]) => ({ userId, ari: toUserAri(userId), operation, field })),
  );
  const lists = await mapWithLimit(requests, async ({ userId, ari, operation, field }) => ({
    userId,
    nodes: await listNodes<WorkItemNode>(
      workItemsQuery(operation, field),
      { userId: ari },
      field,
      undefined,
      SIGNAL_LIMITS.workItemPages,
    ),
  }));

  const found = new Map<string, FoundIssue>();
  for (const { userId, nodes } of lists) {
    for (const { id, createdAt, resolvedAt } of nodes) {
      // Created after the period: neither its dates nor its comments can be inside it.
      if (!id || (createdAt && createdAt.slice(0, 10) > period.to)) continue;
      const issue = found.get(id) ?? {
        id,
        participants: new Set<string>(),
        datedInPeriod: isInPeriod(createdAt, period) || isInPeriod(resolvedAt, period),
        latest: resolvedAt ?? createdAt ?? '',
      };
      issue.participants.add(userId);
      found.set(id, issue);
    }
  }
  return [...found.values()];
};

const listCommentAuthors = async (
  issueId: string,
  userIds: readonly string[],
  period: Period,
  since: string,
): Promise<readonly string[]> => {
  const comments = await listNodes<CommentNode>(
    COMMENTS_QUERY,
    { issueId, since },
    'jiraWorkItemComments',
    undefined,
    SIGNAL_LIMITS.commentPages,
  );
  return comments.flatMap((comment) => {
    if (!isInPeriod(comment.createdAt, period)) return [];
    const author = userIds.find((userId) => isUser(comment.author, userId));
    return author ? [author] : [];
  });
};

/**
 * Work items where any of the users is assignee or reporter. Teamwork Graph has no
 * updated date, so an item belongs to the period by its creation or resolution date
 * or by a comment (rule of D-08, applied by the caller to the users involved).
 * Comments are read for a bounded number of items: those of more users first, then
 * the most recent. Rejects if any query fails.
 */
export const loadIssueActivity = async (
  userIds: readonly string[],
  period: Period,
): Promise<readonly IssueActivity[]> => {
  const issues = [...(await listWorkItems(userIds, period))].sort(
    (a, b) => b.participants.size - a.participants.size || b.latest.localeCompare(a.latest),
  );
  // `since` is relative to today; the period itself is filtered here.
  const sinceDays = Math.ceil((Date.now() - Date.parse(`${period.from}T00:00:00Z`)) / DAY_MS) + 1;
  const commented =
    sinceDays > 0
      ? await mapWithLimit(issues.slice(0, SIGNAL_LIMITS.issuesWithComments), (issue) =>
          listCommentAuthors(issue.id, userIds, period, `P${sinceDays}D`),
        )
      : [];
  return issues.map((issue, index) => ({
    participants: [...issue.participants],
    commentAuthors: commented[index] ?? [],
    datedInPeriod: issue.datedInPeriod,
  }));
};
