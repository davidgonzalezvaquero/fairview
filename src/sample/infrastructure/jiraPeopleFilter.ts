import api, { route } from '@forge/api';
import type { PeopleFilter } from '../domain/ports';
import { SAMPLE_JIRA_BATCH_CONCURRENCY } from '../domain/sampleConstants';
import { mapWithConcurrency } from '../domain/services/mapWithConcurrency';

/** Same page size as `jiraUserProfileReader`; `maxResults` is set to it so no page is cut short. */
const PAGE_SIZE = 50;
const PERSON_TYPE = 'atlassian';

interface BulkUsersResponse {
  readonly values?: readonly {
    readonly accountId?: string;
    readonly accountType?: string;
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
 * GET /rest/api/3/user/bulk returns `accountType` (`atlassian`, `app`, `customer`, `unknown`).
 * Only accounts Jira reports as another type are dropped.
 */
export const jiraPeopleFilter: PeopleFilter = {
  async keepPeople(accountIds) {
    const unique = Array.from(new Set(accountIds));
    const pages = Array.from({ length: Math.ceil(unique.length / PAGE_SIZE) }, (_, index) =>
      unique.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
    );
    const responses = await mapWithConcurrency(pages, SAMPLE_JIRA_BATCH_CONCURRENCY, loadPage);
    const notPeople = new Set(
      responses.flatMap((page) =>
        (page.values ?? []).flatMap((user) =>
          user.accountId && user.accountType && user.accountType !== PERSON_TYPE
            ? [user.accountId]
            : [],
        ),
      ),
    );
    return new Set(unique.filter((accountId) => !notPeople.has(accountId)));
  },
};
