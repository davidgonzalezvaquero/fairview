import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import { err, ok } from '../../../../shared/result';
import type { InsightSentenceInput, InsightViewer } from '../../entities';
import type { InsightSentenceKey, InsightSentenceWriter } from '../../ports';
import {
  makeCrossDependencies,
  NOW,
  peopleOf,
  type PeriodSeed,
} from '../__fixtures__/crossPeriodFakes';
import {
  dataset,
  hr,
  makeDependencies,
  manager,
  review,
  type PersonSeed,
} from '../__fixtures__/insightFakes';
import { getCrossPeriodSummaries } from '../getCrossPeriodSummaries';
import { getReviewSummaries } from '../getReviewSummaries';

/** Keeps the first sentences saved for a key, as the SQL adapter does. */
const sentenceStore = () => {
  const stored = new Map<string, Readonly<Record<string, string>>>();
  const keyOf = (key: InsightSentenceKey): string => JSON.stringify(key);
  return {
    findSentences: jest.fn(async (key: InsightSentenceKey) => stored.get(keyOf(key)) ?? null),
    saveSentences: jest.fn(
      async (key: InsightSentenceKey, sentences: Readonly<Record<string, string>>) => {
        if (!stored.has(keyOf(key))) stored.set(keyOf(key), sentences);
      },
    ),
  };
};

const ACROSS = {
  peerAverage: 'Average peer rating went up.',
  ratingsWithEvidence: 'Evidence held.',
  completion: 'Completion held.',
  selfPeersGap: 'Self and peers got closer.',
  competencies: 'Both competencies went up.',
  evidence: 'Evidence share held.',
};

const writerOf = (reply: Readonly<Record<string, string>> | 'fail') => {
  const write = jest.fn<ReturnType<InsightSentenceWriter['write']>, [InsightSentenceInput]>(
    async () => (reply === 'fail' ? err('INTERNAL_ERROR', 'Rovo unavailable') : ok(reply)),
  );
  const sentenceWriter: InsightSentenceWriter = { version: 7, write };
  return { sentenceWriter, write };
};

const period = (
  id: string,
  periodTo: string,
  rating: 3 | 4,
  numbers: readonly number[] = [1, 2, 3],
  extra: Omit<PersonSeed, 'n'> = {},
): PeriodSeed => ({
  id,
  periodTo,
  people: peopleOf(numbers, { peers: [rating, rating, rating], ...extra }),
});

const crossRun = (
  seeds: readonly PeriodSeed[],
  sentenceDeps: ReturnType<typeof sentences>,
  viewer: InsightViewer = hr,
) =>
  getCrossPeriodSummaries(
    { viewer, range: 'LAST_3_REVIEWS' },
    { ...makeCrossDependencies(seeds), ...sentenceDeps },
  );

const sentences = (reply: Readonly<Record<string, string>> | 'fail' = ACROSS) => ({
  ...writerOf(reply),
  sentences: sentenceStore(),
  clock: { now: () => NOW },
});

const rising = [period('r1', '2025-06-30', 3), period('r2', '2026-06-30', 4)];

describe('getCrossPeriodSummaries', () => {
  it('writes once, stores and then reads the stored sentences', async () => {
    const deps = sentences();

    const first = await crossRun(rising, deps);
    const second = await crossRun(rising, deps);

    expect(first).toEqual({ ok: true, value: { hidden: false, sentences: ACROSS } });
    expect(second).toEqual(first);
    expect(deps.write).toHaveBeenCalledTimes(1);
    expect(deps.sentences.saveSentences).toHaveBeenCalledTimes(1);
  });

  it('sends the facts of the view and keys the cache by kind, version and facts only', async () => {
    const deps = sentences();
    await crossRun(rising, deps);

    const input = deps.write.mock.calls[0] as unknown as readonly [
      { kind: string; facts: { peerAverage: { values: number[] } } },
    ];
    expect(input[0].kind).toBe('ACROSS_REVIEWS');
    expect(input[0].facts.peerAverage.values).toEqual([3, 4]);
    const [key, , generatedAt, keepAfter] = deps.sentences.saveSentences.mock.calls[0] as unknown as [
      InsightSentenceKey,
      unknown,
      string,
      string,
    ];
    expect(Object.keys(key).sort()).toEqual(['facts', 'kind', 'version']);
    expect(key.version).toBe(7);
    expect(generatedAt).toBe(NOW);
    // Provisional: rows older than 30 days are removed after each save.
    expect(keepAfter).toBe('2026-10-31T12:00:00.000Z');
  });

  it('writes again when a figure changes', async () => {
    const deps = sentences();
    await crossRun(rising, deps);
    await crossRun([period('r1', '2025-06-30', 3), period('r2', '2026-06-30', 3)], deps);

    expect(deps.write).toHaveBeenCalledTimes(2);
  });

  it('shares the stored sentences with a viewer who sees the same figures', async () => {
    const deps = sentences();
    const own = { manager: 'acc-boss' };
    const seeds = [
      period('r1', '2025-06-30', 3, [1, 2, 3], own),
      period('r2', '2026-06-30', 4, [1, 2, 3], own),
    ];

    await crossRun(seeds, deps, hr);
    const asManager = await crossRun(seeds, deps, manager);

    expect(asManager).toMatchObject({ ok: true, value: { sentences: ACROSS } });
    expect(deps.write).toHaveBeenCalledTimes(1);
  });

  it('answers ok with no sentences when the LLM fails, saves nothing and tries again', async () => {
    const deps = sentences('fail');

    const first = await crossRun(rising, deps);
    await crossRun(rising, deps);

    expect(first).toEqual({ ok: true, value: { hidden: false, sentences: {} } });
    expect(deps.sentences.saveSentences).not.toHaveBeenCalled();
    expect(deps.write).toHaveBeenCalledTimes(2);
  });

  it('returns only the known keys', async () => {
    const deps = sentences({ peerAverage: 'Up.', invented: 'Nope.', evidence: '' });
    const result = await crossRun(rising, deps);

    expect(result).toEqual({ ok: true, value: { hidden: false, sentences: { peerAverage: 'Up.' } } });
  });

  it('is hidden, without calling the LLM, with fewer than 2 reviews or hidden figures', async () => {
    for (const seeds of [
      [period('r1', '2025-06-30', 3)],
      [period('r1', '2025-06-30', 3), period('r2', '2026-06-30', 4, [1, 2])],
    ]) {
      const deps = sentences();
      expect(await crossRun(seeds, deps)).toEqual({
        ok: true,
        value: { hidden: true, sentences: {} },
      });
      expect(deps.write).not.toHaveBeenCalled();
    }
  });

  it('is FORBIDDEN to a manager of nobody and never calls the LLM', async () => {
    const deps = sentences();
    expect(await crossRun(rising, deps, manager)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('does not count sample reviews for a manager', async () => {
    const deps = sentences();
    const own = { manager: 'acc-boss' };
    const samples = [
      { ...period('r1', '2025-06-30', 3, [1, 2, 3], own), review: { isSample: true } },
      { ...period('r2', '2026-06-30', 4, [1, 2, 3], own), review: { isSample: true } },
    ];

    expect(await crossRun(samples, deps, manager)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('carries no identifier', async () => {
    const result = await crossRun(rising, sentences());
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|Person|reviewId|teamId/);
  });
});

const three: readonly PersonSeed[] = [
  { n: 1, self: 5, peers: [3, 3, 3] },
  { n: 2, self: 5, peers: [3, 3, 3] },
  { n: 3, self: 5, peers: [3, 3, 3] },
];
const REVIEW_REPLY = { competencies: 'Biggest gap in Question 1, closest in Question 2.' };

const reviewRun = (
  people: readonly PersonSeed[],
  sentenceDeps: ReturnType<typeof sentences>,
  overrides: Parameters<typeof makeDependencies>[1] = {},
  viewer: InsightViewer = hr,
) =>
  getReviewSummaries(
    { reviewId: 'r1', viewer },
    { ...makeDependencies(dataset(...people), overrides), ...sentenceDeps },
  );

describe('getReviewSummaries', () => {
  it('writes the sentence of a Closed review once and reads it afterwards', async () => {
    const deps = sentences(REVIEW_REPLY);

    const first = await reviewRun(three, deps);
    const second = await reviewRun(three, deps);

    expect(first).toEqual({ ok: true, value: { hidden: false, sentences: REVIEW_REPLY } });
    expect(second).toEqual(first);
    expect(deps.write).toHaveBeenCalledTimes(1);
    expect(deps.write.mock.calls[0]).toMatchObject([
      { kind: 'REVIEW', facts: { biggestGap: 'Question 1', closestGap: 'Question 2' } },
    ]);
  });

  it('is hidden for an Open review, without calling the LLM', async () => {
    const deps = sentences(REVIEW_REPLY);
    const open = await reviewRun(three, deps, { review: { ...review, status: 'OPEN' } });

    expect(open).toEqual({ ok: true, value: { hidden: true, sentences: {} } });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('is hidden with fewer than 3 people', async () => {
    const deps = sentences(REVIEW_REPLY);
    const two = await reviewRun(three.slice(0, 2), deps);

    expect(two).toEqual({ ok: true, value: { hidden: true, sentences: {} } });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('is hidden when the peers of fewer than 3 people are visible', async () => {
    const deps = sentences(REVIEW_REPLY);
    const result = await reviewRun(
      [three[0] ?? { n: 1 }, three[1] ?? { n: 2 }, { n: 3, submittedPeers: 0 }],
      deps,
    );

    expect(result).toEqual({ ok: true, value: { hidden: true, sentences: {} } });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('answers ok with no sentence when the LLM fails and tries again next time', async () => {
    const deps = sentences('fail');

    const first = await reviewRun(three, deps);
    await reviewRun(three, deps);

    expect(first).toEqual({ ok: true, value: { hidden: false, sentences: {} } });
    expect(deps.sentences.saveSentences).not.toHaveBeenCalled();
    expect(deps.write).toHaveBeenCalledTimes(2);
  });

  it('is FORBIDDEN to a manager of nobody here', async () => {
    const deps = sentences(REVIEW_REPLY);
    const result = await reviewRun(three, deps, {}, manager);

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('carries no identifier', async () => {
    const result = await reviewRun(three, sentences(REVIEW_REPLY));
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|key-|Person|questionId/);
  });
});
