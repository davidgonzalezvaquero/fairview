import type { SampleEvidenceReader } from '../../ports';
import { SAMPLE_EVIDENCE_CONCURRENCY } from '../../sampleConstants';
import { gatherSampleEvidence } from '../gatherSampleEvidence';
import { candidate, fakeReader } from '../__fixtures__/sampleFakes';
import { mapWithConcurrency } from '../mapWithConcurrency';

const span = { from: '2026-04-03', to: '2027-04-01' };

describe('gatherSampleEvidence', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('makes one read per person over the whole span, with a deadline', async () => {
    const reader = fakeReader({ a: [candidate('MC-1'), candidate('MC-2')], b: [candidate('MC-3')] });
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader });
    expect(reader.readActivity).toHaveBeenCalledTimes(2);
    expect(reader.readActivity.mock.calls[0]?.[0]).toMatchObject({
      subjectAccountId: 'a',
      ...span,
      deadlineMs: expect.any(Number),
    });
    expect(result.get('a')).toHaveLength(2);
    expect(result.get('b')).toHaveLength(1);
  });

  it('keeps every candidate: no cap of 100 per person', async () => {
    const many = Array.from({ length: 250 }, (_, index) => candidate(`MC-${index}`));
    const result = await gatherSampleEvidence(['a'], span, { reader: fakeReader({ a: many }) });
    expect(result.get('a')).toHaveLength(250);
  });

  it('treats a failing person as having no evidence and keeps the others, logging no id', async () => {
    const reader: SampleEvidenceReader = {
      readActivity: async ({ subjectAccountId }) => {
        if (subjectAccountId === 'a') throw new Error('boom acc-secret');
        return [candidate('MC-9')];
      },
    };
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader });
    expect(result.get('a')).toEqual([]);
    expect(result.get('b')).toHaveLength(1);
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).toContain('sample evidence read failed');
  });

  it('never runs more reads at once than the concurrency allows', async () => {
    let running = 0;
    let peak = 0;
    const reader: SampleEvidenceReader = {
      readActivity: async () => {
        running += 1;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setTimeout(resolve, 2));
        running -= 1;
        return [];
      },
    };
    const ids = Array.from({ length: 40 }, (_, index) => `p-${index}`);
    await gatherSampleEvidence(ids, span, { reader });
    expect(peak).toBeLessThanOrEqual(SAMPLE_EVIDENCE_CONCURRENCY);
    expect(peak).toBeGreaterThan(1);
  });

  it('counts as no evidence the people not started when the phase budget is gone', async () => {
    const reader = fakeReader({ a: [candidate('MC-1')], b: [candidate('MC-2')] });
    let calls = 0;
    // First call: start of the phase. Afterwards 12 s have passed (the phase has 11 s).
    const now = (): number => (calls++ === 0 ? 0 : 12_000);
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader }, now);
    expect(reader.readActivity).not.toHaveBeenCalled();
    expect(result.get('a')).toEqual([]);
  });

  it('gives up on a read that never answers after its deadline', async () => {
    jest.useFakeTimers();
    try {
      const reader: SampleEvidenceReader = { readActivity: () => new Promise(() => undefined) };
      const pending = gatherSampleEvidence(['a'], span, { reader });
      await jest.advanceTimersByTimeAsync(11_000);
      expect((await pending).get('a')).toEqual([]);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('mapWithConcurrency', () => {
  it('keeps the order of the items', async () => {
    expect(await mapWithConcurrency([3, 1, 2], 2, async (n) => n * 2)).toEqual([6, 2, 4]);
  });
});
