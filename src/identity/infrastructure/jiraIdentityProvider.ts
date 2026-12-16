import api, { route, type APIResponse } from '@forge/api';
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

/**
 * Jira did not answer `/myself`: the app may not be installed in Jira on this site. The code
 * carries only the HTTP status, so the log tells the causes apart without any id.
 */
export class JiraUnavailableError extends Error {
  readonly code: string;

  constructor(status?: number) {
    super('Jira did not answer for the current user');
    this.name = 'JiraUnavailableError';
    this.code = status === undefined ? 'JIRA_REQUEST_FAILED' : `JIRA_HTTP_${status}`;
  }
}

const readMyself = async (): Promise<APIResponse> => {
  try {
    return await api.asUser().requestJira(route`/rest/api/3/myself?expand=groups`);
  } catch {
    // The raw error is not kept: it could carry the site or the user.
    throw new JiraUnavailableError();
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
    const [response, isJiraAdmin] = await Promise.all([readMyself(), readIsJiraAdmin()]);
    if (!response.ok) throw new JiraUnavailableError(response.status);
    const identity = parseIdentity(await response.json());
    return { ...identity, isJiraAdmin };
  },
};
