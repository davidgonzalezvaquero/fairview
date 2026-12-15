import api, { route } from '@forge/api';

/** Users per `/user/bulk` request, Jira's maximum. */
const PAGE_SIZE = 50;

export interface BulkUser {
  readonly accountId?: string;
  readonly displayName?: string;
  readonly avatarUrls?: Readonly<Record<string, string>>;
}

interface BulkUsersResponse {
  readonly values?: readonly BulkUser[];
}

/** `asUser()` in resolvers, `asApp()` where there is no user. */
export type JiraClient = () => Pick<ReturnType<typeof api.asApp>, 'requestJira'>;

const loadPage = async (
  client: JiraClient,
  accountIds: readonly string[],
): Promise<readonly BulkUser[]> => {
  const params = new URLSearchParams(
    accountIds.map((accountId): [string, string] => ['accountId', accountId]),
  );
  params.set('maxResults', String(PAGE_SIZE));
  const response = await client().requestJira(route`/rest/api/3/user/bulk?${params}`, {
    headers: { Accept: 'application/json' },
  });
  // The status only: the request carries accountIds (D-03).
  if (!response.ok) throw new Error(`Jira user lookup failed with status ${response.status}`);
  return ((await response.json()) as BulkUsersResponse).values ?? [];
};

/**
 * Looks the users up in bulk, one request per 50 distinct ids and never one per user.
 * Users Jira does not return are absent from the result.
 */
export const loadBulkUsers = async (
  client: JiraClient,
  accountIds: readonly string[],
): Promise<readonly BulkUser[]> => {
  const unique = Array.from(new Set(accountIds));
  const pages = Array.from({ length: Math.ceil(unique.length / PAGE_SIZE) }, (_, index) =>
    unique.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
  );
  const responses = await Promise.all(pages.map((page) => loadPage(client, page)));
  return responses.flat();
};
