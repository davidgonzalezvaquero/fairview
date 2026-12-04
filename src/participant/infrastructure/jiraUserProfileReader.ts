import api, { route } from '@forge/api';
import type { UserProfile, UserProfileReader } from '../domain/ports';

const PAGE_SIZE = 50;

interface BulkUsersResponse {
  readonly values?: readonly {
    readonly accountId?: string;
    readonly displayName?: string;
    readonly avatarUrls?: Readonly<Record<string, string>>;
  }[];
}

const loadPage = async (accountIds: readonly string[]): Promise<BulkUsersResponse> => {
  const params = new URLSearchParams(
    accountIds.map((accountId): [string, string] => ['accountId', accountId]),
  );
  params.set('maxResults', String(PAGE_SIZE));
  const response = await api.asUser().requestJira(route`/rest/api/3/user/bulk?${params}`, {
    headers: { Accept: 'application/json' },
  });
  // The status only: the request carries accountIds (D-03).
  if (!response.ok) throw new Error(`Jira user lookup failed with status ${response.status}`);
  return (await response.json()) as BulkUsersResponse;
};

/**
 * Names and photos in one bulk lookup (50 users per request, never one request per user).
 * Jira always sends `avatarUrls`: the photo, or its default avatar when the user has none.
 */
export const jiraUserProfileReader: UserProfileReader = {
  async listProfiles(accountIds: readonly string[]): Promise<ReadonlyMap<string, UserProfile>> {
    const unique = Array.from(new Set(accountIds));
    const pages = Array.from({ length: Math.ceil(unique.length / PAGE_SIZE) }, (_, index) =>
      unique.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
    );
    const responses = await Promise.all(pages.map((page) => loadPage(page)));
    return new Map(
      responses.flatMap((page) =>
        (page.values ?? []).flatMap((user) => {
          if (!user.accountId || !user.displayName?.trim()) return [];
          const avatarUrl = user.avatarUrls?.['48x48'];
          return [
            [
              user.accountId,
              { displayName: user.displayName, ...(avatarUrl && { avatarUrl }) },
            ] as const,
          ];
        }),
      ),
    );
  },
};
