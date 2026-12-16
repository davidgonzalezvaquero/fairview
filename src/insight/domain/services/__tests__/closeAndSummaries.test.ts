import type { Result } from '../../../../shared/types';
import type { Review } from '../../entities';
import type { SummaryJob, SummaryMaterial } from '../../ports';
import {
  dataset,
  idOf,
  keyOf,
  makeDependencies,
  project,
  review,
  summary,
} from '../__fixtures__/insightFakes';
import { closeExpiredReviews } from '../closeExpiredReviews';
import { closeReview } from '../closeReview';
import { enqueueReviewSummaries } from '../enqueueReviewSummaries';
import { generatePersonSummary } from '../generatePersonSummary';
import { listRecentlyClosedReviews } from '../listRecentlyClosedReviews';

type Draft = { strengths: string; whereToGrow: string; context: string };

const clock = (now = '2026-07-16T00:00:00.000Z') => ({ now: () => now });
const open: Review = { ...review, status: 'OPEN', closedAt: undefined };
const data = dataset({ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 2 });

const repository = (reviews: Review[]) => ({
  getReview: jest.fn(async (id: string) => reviews.find((r) => r.id === id) ?? null),
  listQuestions: jest.fn(async () => []),
  listQuestionsByReviews: jest.fn(async () => new Map()),
  listReviewsByStatus: jest.fn(async (status: 'OPEN' | 'CLOSED') =>
    reviews.filter((r) => r.status === status),
  ),
  listReviewsManagedBy: jest.fn(async () => []),
  markClosed: jest.fn(async (id: string, closedAt: string) => {
    const index = reviews.findIndex((r) => r.id === id && r.status === 'OPEN');
    const found = reviews[index];
    if (!found) return false;
    reviews[index] = { ...found, status: 'CLOSED', closedAt };
    return true;
  }),
});

describe('closeReview', () => {
  it('closes an open review once', async () => {
    const reviews = repository([open]);
    const deps = { reviews, clock: clock() };
    expect(await closeReview({ reviewId: 'r1' }, deps)).toMatchObject({
      ok: true,
      value: { status: 'CLOSED', closedAt: '2026-07-16T00:00:00.000Z' },
    });
    expect(await closeReview({ reviewId: 'r1' }, deps)).toMatchObject({ ok: false });
    expect(reviews.markClosed).toHaveBeenCalledTimes(1);
  });

  it.each(['DRAFT', 'CLOSED'] as const)('rejects a %s review', async (status) => {
    const reviews = repository([{ ...open, status }]);
    const result = await closeReview({ reviewId: 'r1' }, { reviews, clock: clock() });
    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(reviews.markClosed).not.toHaveBeenCalled();
  });

  it('rejects the loser of a concurrent close', async () => {
    const reviews = repository([open]);
    reviews.markClosed.mockResolvedValue(false);
    const result = await closeReview({ reviewId: 'r1' }, { reviews, clock: clock() });
    expect(result.ok).toBe(false);
  });

  it('stays closed when queueing the summaries fails', async () => {
    const reviews = repository([open]);
    await closeReview({ reviewId: 'r1' }, { reviews, clock: clock() });
    const queue = { enqueue: jest.fn(async () => Promise.reject(new Error('queue'))) };
    await expect(
      enqueueReviewSummaries('r1', { ...makeDependencies(data), reviews, queue }),
    ).rejects.toThrow();
    expect((await reviews.getReview('r1'))?.status).toBe('CLOSED');
  });
});

describe('closeExpiredReviews', () => {
  it.each([
    ['2026-07-15T23:59:59.999Z', []],
    ['2026-07-16T00:00:00.000Z', ['r1']],
  ])('at %s closes %p', async (now, closedIds) => {
    const deps = { reviews: repository([open]), clock: clock(now) };
    expect(await closeExpiredReviews(deps)).toEqual({ closedIds, failed: 0 });
  });

  it('closes a sample Open review after its window like a real one and reads every scope', async () => {
    const reviews = repository([{ ...open, isSample: true }]);
    const result = await closeExpiredReviews({ reviews, clock: clock() });
    expect(result).toEqual({ closedIds: ['r1'], failed: 0 });
    expect(reviews.listReviewsByStatus).toHaveBeenCalledWith('OPEN', { kind: 'ALL' });
  });

  it('goes on after a failure', async () => {
    const reviews = repository([open, { ...open, id: 'r2' }]);
    reviews.markClosed.mockRejectedValueOnce(new Error('sql'));
    expect(await closeExpiredReviews({ reviews, clock: clock() })).toEqual({
      closedIds: ['r2'],
      failed: 1,
    });
  });
});

describe('summary queue', () => {
  it('queues one job per eligible person without a summary, with no accountId', async () => {
    const deps = makeDependencies(data);
    deps.summaries.listSummarizedAccountIds.mockResolvedValue([idOf(2)]);
    const queue = { enqueue: jest.fn<Promise<void>, [readonly SummaryJob[]]>(async () => {}) };
    expect(await enqueueReviewSummaries('r1', { ...deps, queue })).toBe(1);
    expect(queue.enqueue).toHaveBeenCalledWith([{ reviewId: 'r1', personKey: keyOf(1) }]);
  });

  it('queues nothing for an open review', async () => {
    const queue = { enqueue: jest.fn(async () => {}) };
    const deps = makeDependencies(data, { review: open });
    expect(await enqueueReviewSummaries('r1', { ...deps, queue })).toBe(0);
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('sweeps only reviews closed in the last 24 hours', async () => {
    const reviews = repository([
      { ...review, closedAt: '2026-07-16T00:00:00.000Z' },
      { ...review, id: 'old', closedAt: '2026-07-15T23:59:59.999Z' },
    ]);
    const now = clock('2026-07-17T00:00:00.000Z');
    expect(await listRecentlyClosedReviews({ reviews, clock: now })).toEqual(['r1']);
  });
});

describe('summary sweep of samples', () => {
  it('includes a sample Closed review recently closed (scope ALL)', async () => {
    const reviews = repository([
      { ...review, isSample: true, closedAt: '2026-07-16T00:00:00.000Z' },
    ]);
    const now = clock('2026-07-17T00:00:00.000Z');
    expect(await listRecentlyClosedReviews({ reviews, clock: now })).toEqual(['r1']);
    expect(reviews.listReviewsByStatus).toHaveBeenCalledWith('CLOSED', { kind: 'ALL' });
  });
});

describe('generatePersonSummary', () => {
  const setup = (
    overrides: Parameters<typeof makeDependencies>[1] = {},
    seeds = dataset(
      { n: 1, peers: [2, 2, 2] },
      { n: 2, peers: [2, 2, 2] },
      { n: 3, peers: [2, 2, 2] },
      { n: 4, submittedPeers: 2 },
      { n: 5, comments: false },
      { n: 6 },
      { n: 7 },
    ),
  ) => {
    const base = makeDependencies(seeds, {
      projects: [project('ATL', [1, 2, 3], 'Atlas')],
      ...overrides,
    });
    return {
      ...base,
      names: { listRedactionNames: jest.fn(async () => ['Person 1', 'Person 2']) },
      write: jest.fn<Promise<Result<Draft>>, [SummaryMaterial]>(async () => ({
        ok: true,
        value: { strengths: 'S', whereToGrow: 'G', context: 'C' },
      })),
      clock: clock(),
    };
  };
  const job = (n: number) => ({ reviewId: 'r1', personKey: keyOf(n) });

  it('saves a summary built from peer comments and signals only', async () => {
    const deps = setup();
    expect(await generatePersonSummary(job(1), deps)).toBe('DONE');
    const material = deps.write.mock.calls[0]?.[0];
    expect(material?.contextNotes).toEqual(['Atlas: Possible context issue']);
    expect(material?.comments[0]).toEqual({
      label: 'A',
      competency: 'Delivery',
      text: 'Peer comment 1 q1',
    });
    const sent = JSON.stringify(material?.comments);
    for (const secret of ['acc-', 'asg-', 'Self comment', 'rating']) {
      expect(sent).not.toContain(secret);
    }
    expect(deps.summaries.saveSummary).toHaveBeenCalledWith({
      reviewId: 'r1',
      accountId: idOf(1),
      strengths: 'S',
      whereToGrow: 'G',
      context: 'C',
      generatedAt: '2026-07-16T00:00:00.000Z',
    });
  });

  it('has no context note when the project is not clearly lower than the review', async () => {
    // Everyone rates 2: the project equals the review mean, so there is nothing to flag.
    const equal = dataset(
      { n: 1, peers: [2, 2, 2] },
      { n: 2, peers: [2, 2, 2] },
      { n: 3, peers: [2, 2, 2] },
    );
    const deps = setup({}, equal);
    await generatePersonSummary(job(1), deps);
    expect(deps.write.mock.calls[0]?.[0].contextNotes).toEqual([]);
  });

  it('stores an empty context without signals', async () => {
    const deps = setup({ projects: [] });
    await generatePersonSummary(job(1), deps);
    expect(deps.summaries.saveSummary).toHaveBeenCalledWith(
      expect.objectContaining({ context: '' }),
    );
  });

  it.each([
    ['unknown person', 99, {}],
    ['not eligible', 4, {}],
    ['no comments', 5, {}],
    ['already stored', 1, { summary: summary(1) }],
    ['open review', 1, { review: open }],
  ])('skips: %s', async (_name, n, overrides) => {
    const deps = setup(overrides);
    expect(await generatePersonSummary(job(n), deps)).toBe('SKIPPED');
    expect(deps.write).not.toHaveBeenCalled();
    expect(deps.summaries.saveSummary).not.toHaveBeenCalled();
  });

  it.each([
    [
      'the name reader fails',
      (deps: ReturnType<typeof setup>) =>
        deps.names.listRedactionNames.mockRejectedValue(new Error('names')),
    ],
    [
      'a name is blank',
      (deps: ReturnType<typeof setup>) =>
        deps.names.listRedactionNames.mockResolvedValue(['Person 1', ' ']),
    ],
    [
      'projects fail',
      (deps: ReturnType<typeof setup>) =>
        deps.projects?.listProjects.mockRejectedValue(new Error('jira')),
    ],
  ])('retries without calling the LLM when %s', async (_name, arrange) => {
    const deps = setup();
    arrange(deps);
    expect(await generatePersonSummary(job(1), deps)).toBe('RETRY');
    expect(deps.write).not.toHaveBeenCalled();
  });

  it('saves nothing when the LLM or its guardrail fails', async () => {
    const deps = setup();
    deps.write.mockResolvedValue({ ok: false, error: { code: 'INTERNAL_ERROR', message: 'x' } });
    expect(await generatePersonSummary(job(1), deps)).toBe('RETRY');
    expect(deps.summaries.saveSummary).not.toHaveBeenCalled();
  });

  it('reports why it asks for a retry, with fixed reasons only', async () => {
    const onRetry = jest.fn();
    const failedWrite = { ...setup(), onRetry };
    failedWrite.write.mockResolvedValue({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Rovo output rejected: strengths TOO_LONG' },
    });
    await generatePersonSummary(job(1), failedWrite);
    expect(onRetry).toHaveBeenLastCalledWith('WRITE', 'Rovo output rejected: strengths TOO_LONG');

    const noNames = { ...setup(), onRetry };
    noNames.names.listRedactionNames.mockResolvedValue([]);
    await generatePersonSummary(job(1), noNames);
    expect(onRetry).toHaveBeenLastCalledWith('NAMES');

    const broken = { ...setup(), onRetry };
    broken.write.mockRejectedValue(new TypeError('acc-1 said something'));
    await generatePersonSummary(job(1), broken);
    expect(onRetry).toHaveBeenLastCalledWith('EXCEPTION', 'TypeError');
    expect(JSON.stringify(onRetry.mock.calls)).not.toContain('acc-');
  });
});
