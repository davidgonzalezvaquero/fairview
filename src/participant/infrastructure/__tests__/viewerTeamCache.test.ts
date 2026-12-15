import { createViewerCache } from '../viewerTeamCache';

jest.mock('@forge/api', () => ({ getAppContext: jest.fn() }));

interface CacheSetup {
  readonly cache: ReturnType<typeof createViewerCache<string>>;
  readonly advance: (ms: number) => void;
  readonly moveTo: (site: string) => void;
}

const setup = (site = 'site-1'): CacheSetup => {
  let time = 0;
  let installation = site;
  const cache = createViewerCache<string>(
    1000,
    () => time,
    () => installation,
  );
  return {
    cache,
    advance: (ms) => {
      time += ms;
    },
    moveTo: (next) => {
      installation = next;
    },
  };
};

describe('createViewerCache', () => {
  it('reads once per user while fresh, and again once it expires', async () => {
    const { cache, advance } = setup();
    const load = jest.fn(async () => 'teams');

    await cache('acc-a', load);
    await cache('acc-a', load);
    expect(load).toHaveBeenCalledTimes(1);

    advance(1001);
    await cache('acc-a', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('never shares a read between users or sites', async () => {
    const { cache, moveTo } = setup();
    const load = jest.fn(async () => 'teams');

    await cache('acc-a', load);
    await cache('acc-b', load);
    moveTo('site-2');
    await cache('acc-a', load);

    expect(load).toHaveBeenCalledTimes(3);
  });

  it('shares one read between concurrent calls', async () => {
    const { cache } = setup();
    const load = jest.fn(async () => 'teams');

    await Promise.all([cache('acc-a', load), cache('acc-a', load)]);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does not keep a failed read', async () => {
    const { cache } = setup();
    const load = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(new Error('TWG failed'))
      .mockResolvedValueOnce('teams');

    await expect(cache('acc-a', load)).rejects.toThrow('TWG failed');
    await expect(cache('acc-a', load)).resolves.toBe('teams');
  });

  it('serves the last good value when a later read fails, and retries it shortly after', async () => {
    const { cache, advance } = setup();
    const load = jest
      .fn<Promise<string>, []>()
      .mockResolvedValueOnce('teams v1')
      .mockRejectedValueOnce(new Error('TWG rate limited'))
      .mockResolvedValueOnce('teams v2');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(cache('acc-a', load)).resolves.toBe('teams v1');
    advance(1001);
    await expect(cache('acc-a', load)).resolves.toBe('teams v1');
    await expect(cache('acc-a', load)).resolves.toBe('teams v1');
    expect(load).toHaveBeenCalledTimes(2);

    advance(1001);
    await expect(cache('acc-a', load)).resolves.toBe('teams v2');
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('caches nothing outside the Forge runtime', async () => {
    const cache = createViewerCache<string>(
      1000,
      () => 0,
      () => undefined,
    );
    const load = jest.fn(async () => 'teams');

    await cache('acc-a', load);
    await cache('acc-a', load);

    expect(load).toHaveBeenCalledTimes(2);
  });
});
