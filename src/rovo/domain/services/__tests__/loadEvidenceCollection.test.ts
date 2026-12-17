import type { EvidenceCandidate, SourcedEvidenceType } from '../../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../../evidence/domain/ports';
import type { EvidenceCollectionCache, EvidenceCollectionKey } from '../../ports';
import { loadEvidenceCollection } from '../loadEvidenceCollection';

const key: EvidenceCollectionKey = {
  reviewerId: 'acc-me',
  revieweeId: 'acc-lucia',
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
};

const item = (id: string, type: SourcedEvidenceType = 'JIRA'): EvidenceCandidate => ({
  type,
  externalId: id,
  title: `Item ${id}`,
  url: `https://site.example/${id}`,
  activityDates: ['2026-08-01'],
});

const source = (
  type: SourcedEvidenceType,
  searchItems: EvidenceSource['searchItems'],
): EvidenceSource => ({
  type,
  searchItems: jest.fn(searchItems),
  findByUrl: async () => ({ kind: 'NOT_RECOGNISED' }),
});
const ok = (type: SourcedEvidenceType, ...items: EvidenceCandidate[]) =>
  source(type, async () => items);
const broken = (type: SourcedEvidenceType) =>
  source(type, async () => {
    throw new Error('down');
  });

const filterByPeriod: FilterEvidenceByPeriod = (candidates) => candidates;

const FIFTEEN_MINUTES = 15 * 60_000;
const TWO_MINUTES = 2 * 60_000;

/** In-memory double keyed by the whole key, with the 15 minute freshness of the port. */
const fakeCache = (): EvidenceCollectionCache & { puts: number } => {
  const store = new Map<
    string,
    { items: readonly EvidenceCandidate[]; at: Date; freshMs: number }
  >();
  const id = (k: EvidenceCollectionKey) => JSON.stringify(k);
  const cache = {
    puts: 0,
    get: async (k: EvidenceCollectionKey, now: Date) => {
      const entry = store.get(id(k));
      return entry && now.getTime() - entry.at.getTime() < entry.freshMs ? entry.items : undefined;
    },
    put: async (
      k: EvidenceCollectionKey,
      items: readonly EvidenceCandidate[],
      now: Date,
      options?: { readonly partial?: boolean },
    ) => {
      cache.puts += 1;
      store.set(id(k), {
        items,
        at: now,
        freshMs: options?.partial ? TWO_MINUTES : FIFTEEN_MINUTES,
      });
    },
  };
  return cache;
};

const deps = (sources: readonly EvidenceSource[], extra = {}) => ({
  sources,
  filterByPeriod,
  onFailure: jest.fn(),
  timeoutMs: 50,
  ...extra,
});

describe('loadEvidenceCollection', () => {
  const t0 = new Date('2026-12-15T10:00:00Z');

  it('serves a fresh cached collection without calling the sources', async () => {
    const cache = fakeCache();
    const jira = ok('JIRA', item('J-1'));
    await loadEvidenceCollection(key, deps([jira], { cache, now: () => t0 }));
    const again = await loadEvidenceCollection(
      key,
      deps([jira], { cache, now: () => new Date(t0.getTime() + 60_000) }),
    );
    expect(again?.map((i) => i.externalId)).toEqual(['J-1']);
    expect(jira.searchItems).toHaveBeenCalledTimes(1);
  });

  it('ignores an entry older than 15 minutes', async () => {
    const cache = fakeCache();
    const jira = ok('JIRA', item('J-1'));
    await loadEvidenceCollection(key, deps([jira], { cache, now: () => t0 }));
    await loadEvidenceCollection(
      key,
      deps([jira], { cache, now: () => new Date(t0.getTime() + FIFTEEN_MINUTES + 1) }),
    );
    expect(jira.searchItems).toHaveBeenCalledTimes(2);
  });

  it('keeps a collection with a failed source only for 2 minutes', async () => {
    const cache = fakeCache();
    const loom = broken('LOOM');
    const jira = ok('JIRA', item('J-1'));
    const d = deps([jira, loom], { cache, now: () => t0 });
    const result = await loadEvidenceCollection(key, d);
    expect(result?.map((i) => i.externalId)).toEqual(['J-1']);
    expect(d.onFailure).toHaveBeenCalledWith('LOOM', expect.any(Error));
    expect(cache.puts).toBe(1);

    const soon = deps([jira, loom], { cache, now: () => new Date(t0.getTime() + 60_000) });
    await loadEvidenceCollection(key, soon);
    expect(jira.searchItems).toHaveBeenCalledTimes(1);
    expect(soon.onFailure).not.toHaveBeenCalled();

    const later = deps([jira, loom], {
      cache,
      now: () => new Date(t0.getTime() + TWO_MINUTES + 1),
    });
    await loadEvidenceCollection(key, later);
    expect(jira.searchItems).toHaveBeenCalledTimes(2);
  });

  it('does not cache anything when every source failed', async () => {
    const cache = fakeCache();
    await loadEvidenceCollection(key, deps([broken('JIRA')], { cache }));
    expect(cache.puts).toBe(0);
  });

  it('caches when all sources succeed', async () => {
    const cache = fakeCache();
    await loadEvidenceCollection(key, deps([ok('JIRA', item('J-1'))], { cache, now: () => t0 }));
    expect(cache.puts).toBe(1);
  });

  it('returns null when every source failed', async () => {
    const cache = fakeCache();
    const result = await loadEvidenceCollection(
      key,
      deps([broken('JIRA'), broken('LOOM')], { cache }),
    );
    expect(result).toBeNull();
    expect(cache.puts).toBe(0);
  });

  it('a cache entry of another reviewer is not used', async () => {
    const cache = fakeCache();
    const jira = ok('JIRA', item('J-1'));
    await loadEvidenceCollection(key, deps([jira], { cache, now: () => t0 }));
    await loadEvidenceCollection(
      { ...key, reviewerId: 'acc-other' },
      deps([jira], { cache, now: () => t0 }),
    );
    expect(jira.searchItems).toHaveBeenCalledTimes(2);
  });

  it('asks every source for 50 items about the reviewee', async () => {
    const jira = ok('JIRA');
    await loadEvidenceCollection(key, deps([jira]));
    expect(jira.searchItems).toHaveBeenCalledWith(
      expect.objectContaining({ subjectAccountId: 'acc-lucia', limit: 50 }),
    );
  });

  it('still answers when the cache is down, and reports it', async () => {
    const broke: EvidenceCollectionCache = {
      get: async () => {
        throw new Error('sql down');
      },
      put: async () => {
        throw new Error('sql down');
      },
    };
    const d = deps([ok('JIRA', item('J-1'))], { cache: broke });
    await expect(loadEvidenceCollection(key, d)).resolves.toHaveLength(1);
    expect(d.onFailure).toHaveBeenCalledWith('CACHE', expect.any(Error));
  });
});
