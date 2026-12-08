import type { EvidenceSearchQuery } from '../../evidence/domain/ports';
import { logError } from '../../shared/logError';
import { isInPeriod, toDay } from './candidates';
import {
  isUser,
  listNodes,
  toUserAri,
  type GraphUserRef,
} from '../../shared/infrastructure/teamworkGraph';

const DAY_MS = 86_400_000;
const MAX_ISSUES = 30;
const CONCURRENCY = 8;
const MAX_COMMENT_PAGES = 2;

// The work query also returns pages and comments, and repeats items.
export const WORK_ISSUES_QUERY = `
query Fairview_ListWorkIssues($userId: ID!, $after: String) {
  atlassianUserWorkQuery(userId: $userId, first: 25, after: $after) {
    edges { node { ... on JiraWorkItem { id key summary webUrl createdAt resolvedAt } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

// The comment text is never requested.
export const COMMENTS_QUERY = `
query Fairview_ListIssueComments($issueId: ID!, $since: String!, $after: String) {
  jiraWorkItemComments(id: $issueId, since: $since, first: 25, after: $after) {
    edges {
      node { ... on JiraWorkItemComment { createdAt author { ... on AtlassianUser { id } } } }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

export interface IssueNode {
  readonly id?: string | null;
  readonly key?: string | null;
  readonly summary?: string | null;
  readonly webUrl?: string | null;
  readonly createdAt?: string | null;
  readonly resolvedAt?: string | null;
}

export interface CommentedIssue {
  readonly node: IssueNode;
  /** Days of the period on which the subject commented. */
  readonly dates: readonly string[];
}

export interface CommentNode {
  readonly createdAt?: string | null;
  readonly author?: GraphUserRef | null;
}

const isDatedInPeriod = (node: IssueNode, query: EvidenceSearchQuery): boolean =>
  [node.createdAt, node.resolvedAt].some((date) => Boolean(date && isInPeriod(date, query)));

const addCommented = async (
  owned: readonly IssueNode[],
  query: EvidenceSearchQuery,
  sinceDays: number,
  commented: Map<string, CommentedIssue>,
): Promise<void> => {
  const accountId = query.subjectAccountId;
  const worked = await listNodes<IssueNode>(
    WORK_ISSUES_QUERY,
    { userId: toUserAri(accountId) },
    'atlassianUserWorkQuery',
  ).catch((error: unknown) => {
    logError('jira comment evidence', error);
    return [];
  });
  const unique = new Map(
    [...worked, ...owned].flatMap((node) => (node.id ? [[node.id, node] as const] : [])),
  );
  // Issues that only a comment can bring into the period go first.
  const issues = [...unique]
    .sort(([, a], [, b]) => Number(isDatedInPeriod(a, query)) - Number(isDatedInPeriod(b, query)))
    .slice(0, MAX_ISSUES);

  const read = async ([issueId, node]: (typeof issues)[number]): Promise<void> => {
    try {
      const comments = await listNodes<CommentNode>(
        COMMENTS_QUERY,
        { issueId, since: `P${sinceDays}D` },
        'jiraWorkItemComments',
        undefined,
        MAX_COMMENT_PAGES,
      );
      const dates = comments.flatMap((comment) =>
        comment.createdAt &&
        isUser(comment.author, accountId) &&
        isInPeriod(comment.createdAt, query)
          ? [comment.createdAt]
          : [],
      );
      if (dates.length > 0) commented.set(issueId, { node, dates });
    } catch (error) {
      logError('jira comment evidence', error);
    }
  };

  for (let start = 0; start < issues.length; start += CONCURRENCY) {
    await Promise.all(issues.slice(start, start + CONCURRENCY).map(read));
  }
};

/**
 * Issues the subject commented on inside the period. Best effort: on failure or when
 * `budgetMs` runs out it returns what it has, so the other issues are never lost.
 */
export const listCommentedIssues = async (
  owned: readonly IssueNode[],
  query: EvidenceSearchQuery,
  budgetMs: number,
): Promise<readonly CommentedIssue[]> => {
  // `since` is relative to today; the period itself is filtered here.
  const sinceDays =
    Math.ceil((Date.now() - Date.parse(`${toDay(query.periodFrom)}T00:00:00Z`)) / DAY_MS) + 1;
  if (!(sinceDays > 0) || budgetMs <= 0) return [];

  const commented = new Map<string, CommentedIssue>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, budgetMs);
  });
  try {
    await Promise.race([addCommented(owned, query, sinceDays, commented), deadline]);
  } catch (error) {
    logError('jira comment evidence', error);
  } finally {
    clearTimeout(timer);
  }
  return [...commented.values()];
};
