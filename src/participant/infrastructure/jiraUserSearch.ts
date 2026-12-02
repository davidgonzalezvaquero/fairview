import api, { route } from '@forge/api';
import type { UserSearch } from '../domain/ports';

const MAX_RESULTS = 20;
/** Enough for the first screen of a small site; the rest is found by typing. */
const MAX_LISTED = 100;
const PAGE_SIZE = 100;
/** Apps and inactive accounts also fill pages: this bounds the reads. */
const MAX_PAGES = 5;

interface UserSearchResponseItem {
  readonly accountId?: unknown;
  readonly displayName?: unknown;
  readonly accountType?: unknown;
  readonly active?: unknown;
}

type UserEntry = { accountId: string; displayName: string };

const toPeople = (body: readonly UserSearchResponseItem[]): UserEntry[] =>
  body.flatMap((user) =>
    user.accountType === 'atlassian' &&
    user.active === true &&
    typeof user.accountId === 'string' &&
    user.accountId.length > 0 &&
    typeof user.displayName === 'string' &&
    user.displayName.trim().length > 0
      ? [{ accountId: user.accountId, displayName: user.displayName }]
      : [],
  );

const readJson = async (
  path: ReturnType<typeof route>,
  failure: string,
): Promise<readonly UserSearchResponseItem[]> => {
  const response = await api.asUser().requestJira(path, {
    headers: { Accept: 'application/json' },
  });
  // The status only: a search request carries the typed text.
  if (!response.ok) throw new Error(`${failure} with status ${response.status}`);
  return (await response.json()) as readonly UserSearchResponseItem[];
};

/** Active Atlassian accounts from Jira, read as the current user. */
export const jiraUserSearch: UserSearch = {
  /** Jira's user picker, in Jira's order. */
  async searchUsers(query: string) {
    const params = new URLSearchParams({ query, maxResults: String(MAX_RESULTS) });
    return toPeople(
      await readJson(route`/rest/api/3/user/search?${params}`, 'Jira user search failed'),
    );
  },

  /** Every user of the site, page by page, until there are enough people. */
  async listUsers() {
    const people: UserEntry[] = [];
    for (let page = 0; page < MAX_PAGES && people.length < MAX_LISTED; page += 1) {
      const params = new URLSearchParams({
        startAt: String(page * PAGE_SIZE),
        maxResults: String(PAGE_SIZE),
      });
      const body = await readJson(
        route`/rest/api/3/users/search?${params}`,
        'Jira user list failed',
      );
      people.push(...toPeople(body));
      if (body.length < PAGE_SIZE) break;
    }
    return people.slice(0, MAX_LISTED);
  },
};
