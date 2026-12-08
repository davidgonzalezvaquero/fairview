import api, { type APIResponse } from '@forge/api';
import { sendWithRetry } from './retryTeamworkGraph';

const USER_ARI_PREFIX = 'ari:cloud:identity::user/';
const ACCOUNT_ID = /^[A-Za-z0-9:_-]+$/;
/** Stops paginating early so a long history still returns inside the callers' time budgets. */
const PAGINATION_BUDGET_MS = 5_000;
const MAX_PAGES = 10;

export interface GraphUserRef {
  readonly id?: string | null;
}

interface GraphConnection<T> {
  readonly edges?: readonly { readonly node?: T | null }[];
  readonly pageInfo?: { readonly hasNextPage?: boolean; readonly endCursor?: string | null };
}

interface GraphResponse<T> {
  readonly data?: Record<string, GraphConnection<T> | null | undefined> | null;
  readonly errors?: readonly unknown[];
}

export const toUserAri = (accountId: string): string => {
  if (!ACCOUNT_ID.test(accountId)) throw new Error('Invalid account identifier');
  return `${USER_ARI_PREFIX}${accountId}`;
};

export const isUser = (user: GraphUserRef | null | undefined, accountId: string): boolean =>
  user?.id === accountId || user?.id === `${USER_ARI_PREFIX}${accountId}`;

/** Errors are rebuilt here: raw ones can carry queries or accountIds (D-03). */
const requestPage = async <T>(
  query: string,
  variables: Record<string, unknown>,
  field: string,
): Promise<GraphConnection<T>> => {
  let body: GraphResponse<T>;
  try {
    const reply = await sendWithRetry<APIResponse, GraphResponse<T>>(() =>
      api.asUser().requestTeamworkGraph(query, variables, undefined, undefined),
    );
    if (!reply.response.ok) throw new Error('status');
    body = reply.body;
  } catch {
    throw new Error('Teamwork Graph request failed');
  }
  const connection = body.data?.[field];
  if (body.errors?.length || !connection) throw new Error('Teamwork Graph query failed');
  return connection;
};

export const listNodes = async <T>(
  query: string,
  variables: Record<string, unknown>,
  field: string,
  isLastPage: (nodes: readonly T[]) => boolean = () => false,
  maxPages: number = MAX_PAGES,
  /** Time after which it stops paginating and returns what it has. Default 5 s. */
  budgetMs: number = PAGINATION_BUDGET_MS,
): Promise<readonly T[]> => {
  const startedAt = Date.now();
  const found: T[] = [];
  let after: string | undefined;

  for (let page = 0; page < maxPages; page += 1) {
    const connection = await requestPage<T>(query, { ...variables, after }, field);
    const nodes = (connection.edges ?? []).flatMap((edge) => (edge.node ? [edge.node] : []));
    found.push(...nodes);
    after = connection.pageInfo?.hasNextPage
      ? (connection.pageInfo.endCursor ?? undefined)
      : undefined;
    if (!after || isLastPage(nodes)) return found;
    if (Date.now() - startedAt >= budgetMs) break;
  }
  // Partial results: leave a trace, with the query field only (no ids or content).
  if (after) console.warn(`Teamwork Graph list truncated: ${field}`);
  return found;
};
