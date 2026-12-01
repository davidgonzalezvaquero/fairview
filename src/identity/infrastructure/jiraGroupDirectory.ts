import api, { route } from '@forge/api';
import type { GroupDirectory } from '../domain/ports';

const PAGE_SIZE = 50;

interface GroupPickerResponse {
  readonly groups?: readonly { readonly name?: unknown }[];
}

/** Group names from the Jira group picker, read as the current user. */
export const jiraGroupDirectory: GroupDirectory = {
  async searchGroups(query: string): Promise<readonly string[]> {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/groups/picker?query=${query}&maxResults=${PAGE_SIZE}`);
    if (!response.ok) {
      throw new Error(`Jira group picker failed with status ${response.status}`);
    }
    const body = (await response.json()) as GroupPickerResponse;
    return (body.groups ?? [])
      .map((group) => group.name)
      .filter((name): name is string => typeof name === 'string' && name.length > 0);
  },
};
