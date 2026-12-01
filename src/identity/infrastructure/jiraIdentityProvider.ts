import api, { route } from '@forge/api';
import { logError } from '../../shared/logError';
import type { JiraIdentity } from '../../shared/types';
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

interface JiraPermissionsResponse {
  readonly permissions?: { readonly ADMINISTER?: { readonly havePermission?: boolean } };
}

/**
 * The permission, not a group name: default admin group names differ between sites.
 * A failed lookup means "not an administrator" (fails closed) without blocking everyone
 * else, who only need their account id.
 */
const readIsJiraAdmin = async (): Promise<boolean> => {
  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
    if (!response.ok) {
      throw new Error(`Jira /mypermissions failed with status ${response.status}`);
    }
    const body = (await response.json()) as JiraPermissionsResponse;
    return body.permissions?.ADMINISTER?.havePermission === true;
  } catch (error) {
    logError('Jira administrator lookup failed', error);
    return false;
  }
};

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
    const [response, isJiraAdmin] = await Promise.all([
      api.asUser().requestJira(route`/rest/api/3/myself?expand=groups`),
      readIsJiraAdmin(),
    ]);
    if (!response.ok) {
      throw new Error(`Jira /myself failed with status ${response.status}`);
    }
    const identity = parseIdentity(await response.json());
    // eslint-disable-next-line no-console
    console.info('Fairview Jira identity resolved', {
      groupCount: identity.groups.length,
      isJiraAdmin,
    });
    return { ...identity, isJiraAdmin };
  },
};
