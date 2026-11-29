import api, { route } from '@forge/api';
import { assertAccountId, mapWithLimit, SIGNAL_LIMITS, type Period } from './signalQuery';

interface ContentSearch {
  readonly results?: readonly { readonly content?: { readonly id?: string } }[];
}

/**
 * `contributor` means the user created or edited the page at some point, not
 * necessarily inside the period: an approximation taken from spike-d10.md.
 *
 * TODO(D-10): stays on CQL. Teamwork Graph has no verified equivalent of
 * co-edited pages: `atlassianUserWorkQuery` was probed for the current user only,
 * and `confluencePageContributors` returns no dates. See docs/DECISIONS.md.
 */
const listPageIds = async (accountId: string, period: Period): Promise<ReadonlySet<string>> => {
  const cql =
    `type = page AND contributor = "${assertAccountId(accountId)}"` +
    ` AND created < "${period.toExclusive}" AND lastmodified >= "${period.from}"`;
  const response = await api
    .asUser()
    .requestConfluence(
      route`/wiki/rest/api/search?cql=${cql}&limit=${SIGNAL_LIMITS.pagesPerUser}`,
      { headers: { Accept: 'application/json' } },
    );
  if (!response.ok) throw new Error(`Confluence search failed with status ${response.status}`);
  const body = (await response.json()) as ContentSearch;
  return new Set(
    (body.results ?? []).flatMap((result) => (result.content?.id ? [result.content.id] : [])),
  );
};

export const loadPagesByUser = async (
  userIds: readonly string[],
  period: Period,
): Promise<ReadonlyMap<string, ReadonlySet<string>>> =>
  new Map(await mapWithLimit(userIds, async (id) => [id, await listPageIds(id, period)] as const));
