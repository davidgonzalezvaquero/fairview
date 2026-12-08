import type { EvidenceSource } from '../../../../evidence/domain/ports';
import { gatherSampleEvidence } from '../gatherSampleEvidence';
import { candidate, jiraSource } from '../__fixtures__/sampleFakes';
import { mapWithConcurrency } from '../mapWithConcurrency';

const period = { periodFrom: '2027-01-01', periodTo: '2027-04-01' };

describe('gatherSampleEvidence', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('uses only the given source and the period filter', async () => {
    const filterByPeriod = jest.fn((items: readonly unknown[]) => items.slice(0, 1)) as never;
    const result = await gatherSampleEvidence(['a'], period, {
      sources: [jiraSource({ a: [candidate('MC-1'), candidate('MC-2')] })],
      filterByPeriod,
    });
    expect(filterByPeriod).toHaveBeenCalled();
    expect(result.get('a')).toHaveLength(1);
  });

  it('treats a failing person as having no evidence and keeps the others', async () => {
    const source: EvidenceSource = {
      ...jiraSource({ b: [candidate('MC-9')] }),
      searchItems: async (query) => {
        if (query.subjectAccountId === 'a') throw new Error('boom acc-secret');
        return [candidate('MC-9')];
      },
    };
    const result = await gatherSampleEvidence(['a', 'b'], period, { sources: [source], filterByPeriod: (c) => c });
    expect(result.get('a')).toEqual([]);
    expect(result.get('b')).toHaveLength(1);
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).not.toContain('acc-secret');
  });

  it('never runs more than 8 searches at once', async () => {
    let running = 0;
    let peak = 0;
    const source: EvidenceSource = {
      ...jiraSource({}),
      searchItems: async () => {
        running += 1;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setTimeout(resolve, 2));
        running -= 1;
        return [];
      },
    };
    const ids = Array.from({ length: 30 }, (_, index) => `p-${index}`);
    await gatherSampleEvidence(ids, period, { sources: [source], filterByPeriod: (c) => c });
    expect(peak).toBeLessThanOrEqual(8);
    expect(peak).toBeGreaterThan(1);
  });
});

describe('mapWithConcurrency', () => {
  it('keeps the order of the items', async () => {
    expect(await mapWithConcurrency([3, 1, 2], 2, async (n) => n * 2)).toEqual([6, 2, 4]);
  });
});
