import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { EvidenceCollectionKey } from '../../domain/ports';
import { sqlEvidenceCollectionCache } from '../sqlEvidenceCollectionCache';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

const key: EvidenceCollectionKey = {
  reviewerId: 'acc-me',
  revieweeId: 'acc-lucia',
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
};
const items: readonly EvidenceCandidate[] = [
  {
    type: 'LOOM',
    externalId: 'abc',
    title: 'Video',
    url: 'https://www.loom.com/share/abc',
    description: 'd',
    activityDates: ['2026-12-10T00:00:00Z'],
  },
];
const now = new Date('2026-12-15T10:00:00.000Z');

describe('sqlEvidenceCollectionCache', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset().mockResolvedValue({ rows: [] });
  });

  it('round-trips a payload', async () => {
    await sqlEvidenceCollectionCache.put(key, items, now);
    const stored = mockBindParams.mock.calls[0] as string[];
    expect(stored.slice(0, 4)).toEqual(['acc-me', 'acc-lucia', '2026-07-01', '2026-12-31']);

    mockExecute.mockResolvedValue({
      rows: [{ payload: stored[4], fetched_at: stored[5], fresh_for_ms: stored[6] }],
    });
    const later = new Date(now.getTime() + 60_000);
    await expect(sqlEvidenceCollectionCache.get(key, later)).resolves.toEqual(items);
    expect(mockBindParams).toHaveBeenLastCalledWith(
      'acc-me',
      'acc-lucia',
      '2026-07-01',
      '2026-12-31',
    );
  });

  it('upserts the same key', async () => {
    await sqlEvidenceCollectionCache.put(key, items, now);
    const query = mockPrepare.mock.calls[0]?.[0] as string;
    expect(query).toMatch(/INSERT INTO evidence_collection/);
    expect(query).toMatch(/ON DUPLICATE KEY UPDATE/);
  });

  it('a partial collection is fresh for 2 minutes only', async () => {
    await sqlEvidenceCollectionCache.put(key, items, now, { partial: true });
    const stored = mockBindParams.mock.calls[0] as unknown[];
    expect(stored[6]).toBe(120_000);
    mockExecute.mockResolvedValue({
      rows: [{ payload: stored[4], fetched_at: stored[5], fresh_for_ms: stored[6] }],
    });
    await expect(
      sqlEvidenceCollectionCache.get(key, new Date(now.getTime() + 119_000)),
    ).resolves.toEqual(items);
    await expect(
      sqlEvidenceCollectionCache.get(key, new Date(now.getTime() + 121_000)),
    ).resolves.toBeUndefined();
  });

  it('a full collection is stored as fresh for 15 minutes', async () => {
    await sqlEvidenceCollectionCache.put(key, items, now);
    expect((mockBindParams.mock.calls[0] as unknown[])[6]).toBe(900_000);
  });

  it('put also purges rows older than 15 minutes', async () => {
    await sqlEvidenceCollectionCache.put(key, items, now);
    expect(mockPrepare).toHaveBeenCalledTimes(2);
    expect(mockPrepare.mock.calls[1]?.[0]).toMatch(/evidence_collection WHERE fetched_at < \?/);
    expect(mockBindParams).toHaveBeenLastCalledWith(
      new Date(now.getTime() - 15 * 60_000).toISOString(),
    );
  });

  it('get ignores an expired row', async () => {
    mockExecute.mockResolvedValue({
      rows: [{ payload: JSON.stringify(items), fetched_at: now.toISOString() }],
    });
    const stale = new Date(now.getTime() + 15 * 60_000 + 1);
    await expect(sqlEvidenceCollectionCache.get(key, stale)).resolves.toBeUndefined();
  });

  it('get returns undefined when there is no row', async () => {
    await expect(sqlEvidenceCollectionCache.get(key, now)).resolves.toBeUndefined();
  });

  it('treats a corrupt payload as a miss', async () => {
    mockExecute.mockResolvedValue({
      rows: [{ payload: 'not json', fetched_at: now.toISOString() }],
    });
    await expect(sqlEvidenceCollectionCache.get(key, now)).resolves.toBeUndefined();
    mockExecute.mockResolvedValue({
      rows: [{ payload: '{"a":1}', fetched_at: now.toISOString() }],
    });
    await expect(sqlEvidenceCollectionCache.get(key, now)).resolves.toBeUndefined();
  });
});
