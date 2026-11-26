import api, { route } from '@forge/api';
import type { JiraIdentity } from '../../shared/types';
import { DEFAULT_HR_GROUP } from '../domain/entities';
import type { IdentityProvider } from '../domain/ports';

interface JiraGroup {
  readonly name?: string;
}

interface JiraMyselfResponse {
  readonly accountId?: string;
  readonly groups?: {
    readonly items?: readonly JiraGroup[];
  };
}

const parseIdentity = (body: unknown): JiraIdentity => {
  if (body === null || typeof body !== 'object') {
    throw new Error('Unexpected Jira response for /myself');
  }
  const { accountId, groups } = body as JiraMyselfResponse;
  if (typeof accountId !== 'string' || accountId.length === 0) {
    throw new Error('Jira response for /myself has no accountId');
  }
  const names = (groups?.items ?? [])
    .map((group) => group.name)
    .filter((name): name is string => typeof name === 'string' && name.length > 0);
  return { accountId, groups: names };
};

export const jiraIdentityProvider: IdentityProvider = {
  async getCurrentIdentity(): Promise<JiraIdentity> {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/myself?expand=groups`);
    if (!response.ok) {
      throw new Error(`Jira /myself failed with status ${response.status}`);
    }
    const identity = parseIdentity(await response.json());
    // eslint-disable-next-line no-console
    console.info('Fairview Jira identity resolved', {
      groupCount: identity.groups.length,
      hasDefaultHrGroup: identity.groups.includes(DEFAULT_HR_GROUP),
    });
    return identity;
  },
};
