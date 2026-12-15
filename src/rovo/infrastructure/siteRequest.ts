import api, { route, type Route } from '@forge/api';

/** A Jira REST read. Returns `undefined` when the item does not exist or the user cannot see it. */
export const readSiteJson = async <T>(path: Route): Promise<T | undefined> => {
  let status: number;
  try {
    const response = await api
      .asUser()
      .requestJira(path, { headers: { Accept: 'application/json' } });
    if (response.ok) return (await response.json()) as T;
    status = response.status;
  } catch {
    throw new Error('Site request failed');
  }
  if (status === 400 || status === 403 || status === 404) return undefined;
  throw new Error(`Site request failed with status ${status}`);
};

/** Not cached: a warm function instance can serve other sites. */
export const loadSiteUrl = async (): Promise<URL> => {
  const info = await readSiteJson<{ readonly baseUrl?: string }>(route`/rest/api/3/serverInfo`);
  if (!info?.baseUrl) throw new Error('Site address unavailable');
  return new URL(info.baseUrl);
};
