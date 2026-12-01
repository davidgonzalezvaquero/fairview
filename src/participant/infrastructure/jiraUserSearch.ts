import api, { route } from '@forge/api';
import type { UserSearch } from '../domain/ports';

const MAX_RESULTS = 20;

interface UserSearchResponseItem {
  readonly accountId?: unknown;
  readonly displayName?: unknown;
  readonly accountType?: unknown;
  readonly active?: unknown;
}

/** Active Atlassian accounts from the Jira user picker, in Jira's order, read as the current user. */
export const jiraUserSearch: UserSearch = {
  async searchUsers(query: string) {
    const params = new URLSearchParams({ query, maxResults: String(MAX_RESULTS) });
    const response = await api.asUser().requestJira(route`/rest/api/3/user/search?${params}`, {
      headers: { Accept: 'application/json' },
    });
    // The status only: the request carries the typed text.
    if (!response.ok) throw new Error(`Jira user search failed with status ${response.status}`);
    const body = (await response.json()) as readonly UserSearchResponseItem[];
    return body.flatMap((user) =>
      user.accountType === 'atlassian' &&
      user.active === true &&
      typeof user.accountId === 'string' &&
      user.accountId.length > 0 &&
      typeof user.displayName === 'string' &&
      user.displayName.trim().length > 0
        ? [{ accountId: user.accountId, displayName: user.displayName }]
        : [],
    );
  },
};
