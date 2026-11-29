import api, { route, type Route } from '@forge/api';

type Product = 'jira' | 'confluence';

/** Returns `undefined` when the item does not exist or the user cannot see it. */
export const readSiteJson = async <T>(product: Product, path: Route): Promise<T | undefined> => {
  let status: number;
  try {
    const client = api.asUser();
    const options = { headers: { Accept: 'application/json' } };
    const response =
      product === 'jira'
        ? await client.requestJira(path, options)
        : await client.requestConfluence(path, options);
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
  const info = await readSiteJson<{ readonly baseUrl?: string }>(
    'jira',
    route`/rest/api/3/serverInfo`,
  );
  if (!info?.baseUrl) throw new Error('Site address unavailable');
  return new URL(info.baseUrl);
};
