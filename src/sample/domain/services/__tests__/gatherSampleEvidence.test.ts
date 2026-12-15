import type { SampleEvidenceReader } from '../../ports';
import { gatherSampleEvidence } from '../gatherSampleEvidence';
import { candidate, fakeReader } from '../__fixtures__/sampleFakes';
import { mapWithConcurrency } from '../mapWithConcurrency';

const span = { from: '2026-04-03', to: '2027-04-01' };

describe('gatherSampleEvidence', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('makes one read for everyone over the whole span, with a deadline', async () => {
    const reader = fakeReader({
      a: [candidate('MC-1'), candidate('MC-2')],
      b: [candidate('MC-3')],
    });
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader });
    expect(reader.readActivity).toHaveBeenCalledTimes(1);
    expect(reader.readActivity.mock.calls[0]?.[0]).toMatchObject({
      subjectAccountIds: ['a', 'b'],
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

  it('treats everyone as having no evidence when the read fails, logging no id', async () => {
    const reader: SampleEvidenceReader = {
      readActivity: async () => {
        throw new Error('boom acc-secret');
      },
    };
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader });
    expect(result.get('a')).toEqual([]);
    expect(result.get('b')).toEqual([]);
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).toContain(
      'sample evidence read failed',
    );
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).not.toContain('acc-secret');
  });

  it('gives an empty list to a person the reader did not return', async () => {
    const reader: SampleEvidenceReader = {
      readActivity: async () => new Map([['a', [candidate('MC-1')]]]),
    };
    const result = await gatherSampleEvidence(['a', 'b'], span, { reader });
    expect(result.get('a')).toHaveLength(1);
    expect(result.get('b')).toEqual([]);
  });

  it('gives up on a read that never answers after the phase budget', async () => {
    jest.useFakeTimers();
    try {
      const reader: SampleEvidenceReader = { readActivity: () => new Promise(() => undefined) };
      const pending = gatherSampleEvidence(['a'], span, { reader });
      await jest.advanceTimersByTimeAsync(12_000);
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
