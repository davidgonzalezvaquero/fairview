import { listNodes, toUserAri } from '../../shared/infrastructure/teamworkGraph';
import type { Period } from '../../shared/infrastructure/queryPeriod';
import { mapWithLimit, SIGNAL_LIMITS } from './signalQuery';

// The work query also returns issues and comments; only pages match the fragment.
const PAGES_QUERY = `
query Fairview_ListCoeditPages($userId: ID!, $after: String) {
  atlassianUserWorkQuery(userId: $userId, first: 25, after: $after) {
    edges { node { ... on ConfluencePage { pageId createdAt lastUpdatedAt } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface PageNode {
  readonly pageId?: string | null;
  readonly createdAt?: string | null;
  readonly lastUpdatedAt?: string | null;
}

/** Same window as the evidence: created before the period ends, touched after it starts. */
const touchesPeriod = (node: PageNode, period: Period): boolean => {
  const lastActivity = node.lastUpdatedAt ?? node.createdAt;
  return (
    !!node.createdAt &&
    !!lastActivity &&
    node.createdAt < period.toExclusive &&
    lastActivity >= period.from
  );
};

/**
 * Pages in the user's Teamwork Graph work. The graph does not say when this user worked on
 * a page, so the page's own dates are an approximation (D-10), as `contributor` was before.
 */
const listPageIds = async (accountId: string, period: Period): Promise<ReadonlySet<string>> => {
  const nodes = await listNodes<PageNode>(
    PAGES_QUERY,
    { userId: toUserAri(accountId) },
    'atlassianUserWorkQuery',
    () => false,
    SIGNAL_LIMITS.pageActivityPages,
  );
  return new Set(
    nodes.flatMap((node) => (node.pageId && touchesPeriod(node, period) ? [node.pageId] : [])),
  );
};

export const loadPagesByUser = async (
  userIds: readonly string[],
  period: Period,
): Promise<ReadonlyMap<string, ReadonlySet<string>>> =>
  new Map(await mapWithLimit(userIds, async (id) => [id, await listPageIds(id, period)] as const));
