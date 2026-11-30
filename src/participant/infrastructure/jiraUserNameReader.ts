import api, { route } from '@forge/api';
import type { UserNameReader } from '../domain/ports';

const PAGE_SIZE = 50;

interface BulkUsersResponse {
  readonly values?: readonly { readonly accountId?: string; readonly displayName?: string }[];
}

/** `asUser()` in resolvers, `asApp()` where there is no user. */
type JiraIdentity = () => Pick<ReturnType<typeof api.asApp>, 'requestJira'>;

const loadPage = async (
  identity: JiraIdentity,
  accountIds: readonly string[],
): Promise<BulkUsersResponse> => {
  const params = new URLSearchParams(
    accountIds.map((accountId): [string, string] => ['accountId', accountId]),
  );
  params.set('maxResults', String(PAGE_SIZE));
  const response = await identity().requestJira(route`/rest/api/3/user/bulk?${params}`, {
    headers: { Accept: 'application/json' },
  });
  // The status only: the request carries accountIds (D-03).
  if (!response.ok) throw new Error(`Jira user lookup failed with status ${response.status}`);
  return (await response.json()) as BulkUsersResponse;
};

/** A user Jira does not return, or without a name, has no entry. */
export const createUserNameReader = (identity: JiraIdentity): UserNameReader => ({
  async listDisplayNames(accountIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const unique = Array.from(new Set(accountIds));
    const pages = Array.from({ length: Math.ceil(unique.length / PAGE_SIZE) }, (_, index) =>
      unique.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
    );
    const responses = await Promise.all(pages.map((page) => loadPage(identity, page)));
    return new Map(
      responses.flatMap((page) =>
        (page.values ?? []).flatMap((user) =>
          user.accountId && user.displayName?.trim()
            ? [[user.accountId, user.displayName] as const]
            : [],
        ),
      ),
    );
  },
});

/** Reads as the current user. */
export const jiraUserNameReader: UserNameReader = createUserNameReader(() => api.asUser());
