import type { InsightSentenceKey } from '../../domain/ports';
import { sqlInsightSentenceRepository } from '../sqlInsightSentenceRepository';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

const series = {
  unit: 'RATING' as const,
  periods: ['Q1 2026', 'Q2 2026'],
  values: [3, 4],
  change: 1,
  changeSinceFirst: 1,
  direction: 'UP' as const,
  streak: 1,
};
const key: InsightSentenceKey = {
  kind: 'ACROSS_REVIEWS',
  version: 1,
  facts: { peerAverage: series, completion: { ...series, unit: 'PERCENT' } },
};
/** Same facts, properties declared in another order. */
const reordered: InsightSentenceKey = {
  facts: {
    completion: {
      streak: 1,
      direction: 'UP',
      changeSinceFirst: 1,
      change: 1,
      values: [3, 4],
      periods: ['Q1 2026', 'Q2 2026'],
      unit: 'PERCENT',
    },
    peerAverage: series,
  },
  version: 1,
  kind: 'ACROSS_REVIEWS',
};

const hashOfCall = (call: number): unknown => mockBindParams.mock.calls[call]?.[0];

describe('sqlInsightSentenceRepository', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset().mockResolvedValue({ rows: [] });
  });

  it('gives the same key to the same figures in any property order', async () => {
    await sqlInsightSentenceRepository.findSentences(key);
    await sqlInsightSentenceRepository.findSentences(reordered);

    expect(hashOfCall(0)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashOfCall(1)).toBe(hashOfCall(0));
  });

  it('changes the key with a figure, the kind or the prompt version', async () => {
    const changed = { ...key, facts: { peerAverage: { ...series, values: [3, 5] } } };
    for (const other of [changed, { ...key, version: 2 }]) {
      await sqlInsightSentenceRepository.findSentences(other);
    }
    await sqlInsightSentenceRepository.findSentences(key);

    expect(new Set([hashOfCall(0), hashOfCall(1), hashOfCall(2)]).size).toBe(3);
  });

  it('reads the stored sentences', async () => {
    mockExecute.mockResolvedValue({ rows: [{ sentences: '{"peerAverage":"Up."}' }] });
    await expect(sqlInsightSentenceRepository.findSentences(key)).resolves.toEqual({
      peerAverage: 'Up.',
    });
  });

  it.each(['not json', '[]', '{}', '{"peerAverage":3}', 'null'])(
    'reads %s as absent',
    async (text) => {
      mockExecute.mockResolvedValue({ rows: [{ sentences: text }] });
      await expect(sqlInsightSentenceRepository.findSentences(key)).resolves.toBeNull();
    },
  );

  it('reads no row as absent', async () => {
    await expect(sqlInsightSentenceRepository.findSentences(key)).resolves.toBeNull();
  });

  it('inserts ignoring a duplicate, then removes the expired rows with a single statement', async () => {
    await sqlInsightSentenceRepository.saveSentences(
      key,
      { peerAverage: 'Up.' },
      '2026-12-10T00:00:00.000Z',
      '2026-11-10T00:00:00.000Z',
    );

    expect(mockPrepare).toHaveBeenCalledTimes(2);
    expect(String(mockPrepare.mock.calls[0]?.[0])).toMatch(
      /INSERT INTO insight_sentences[\s\S]*ON DUPLICATE KEY UPDATE cache_key = cache_key/,
    );
    expect(String(mockPrepare.mock.calls[1]?.[0])).toBe(
      'DELETE FROM insight_sentences WHERE generated_at < ?',
    );
    expect(mockBindParams.mock.calls[1]).toEqual(['2026-11-10T00:00:00.000Z']);
  });

  it('stores only the hash, the kind, the sentences and the date', async () => {
    await sqlInsightSentenceRepository.saveSentences(
      key,
      { peerAverage: 'Up.' },
      '2026-12-10T00:00:00.000Z',
      '2026-11-10T00:00:00.000Z',
    );

    expect(mockBindParams.mock.calls[0]).toEqual([
      hashOfCall(0),
      'ACROSS_REVIEWS',
      '{"peerAverage":"Up."}',
      '2026-12-10T00:00:00.000Z',
    ]);
    expect(JSON.stringify(mockBindParams.mock.calls)).not.toMatch(/acc-|reviewId|teamId/);
  });
});
