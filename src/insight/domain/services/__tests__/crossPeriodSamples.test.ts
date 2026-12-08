import type { InsightViewer } from '../../entities';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import { makeCrossDependencies, peopleOf, type PeriodSeed } from '../__fixtures__/crossPeriodFakes';
import { hr, manager, type PersonSeed } from '../__fixtures__/insightFakes';
import { countsInGeneralInsights, isBornClosedSample } from '../countsInGeneralInsights';
import { getCrossPeriodInsights } from '../getCrossPeriodInsights';
import { getCrossPeriodThemes } from '../getCrossPeriodThemes';
import { loadCrossPeriodContext } from '../loadCrossPeriodContext';
import { reviewOf } from '../__fixtures__/crossPeriodFakes';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBefore = (day: string, days: number): string =>
  new Date(Date.parse(day) - days * DAY_MS).toISOString().slice(0, 10);

/** A sample created Closed: its window opened before its period ended. */
const born = (periodTo: string) => ({
  isSample: true,
  windowOpens: daysBefore(periodTo, 14),
  windowCloses: daysBefore(periodTo, 7),
});
/** The Open sample of a set, closed by itself later: its window opened the day its period ended. */
const closedOpen = { isSample: true, windowOpens: '2026-03-31', windowCloses: '2026-04-30' };

const period = (
  id: string,
  periodTo: string,
  review: PeriodSeed['review'] = {},
  people: readonly PersonSeed[] = peopleOf([1, 2, 3]),
): PeriodSeed => ({ id, periodTo, people, review });

const shown = async (seeds: readonly PeriodSeed[], viewer: InsightViewer = hr) => {
  const result = await getCrossPeriodInsights(
    { viewer, range: 'LAST_2_YEARS' },
    makeCrossDependencies(seeds),
  );
  return result.ok ? result.value.reviews : result;
};

describe('which samples count in the general insights (D-07 point 14)', () => {
  it('counts real reviews and samples created Closed, oldest first, for an HR admin', async () => {
    const reviews = await shown([
      period('real', '2025-12-31'),
      period('s0', '2026-03-31', born('2026-03-31')),
      period('s1', '2025-06-30', born('2025-06-30')),
    ]);
    expect(Array.isArray(reviews) && reviews.map((r) => r.reviewId)).toEqual(['s1', 'real', 's0']);
  });

  it('flags includesSampleData only when a shown review is a sample, and puts no isSample in the reviews', async () => {
    const view = async (seeds: readonly PeriodSeed[]) => {
      const result = await getCrossPeriodInsights(
        { viewer: hr, range: 'LAST_2_YEARS' },
        makeCrossDependencies(seeds),
      );
      if (!result.ok) throw new Error('expected ok');
      return result.value;
    };
    const mixed = await view([
      period('real', '2025-12-31'),
      period('s0', '2026-03-31', born('2026-03-31')),
    ]);
    expect(mixed.includesSampleData).toBe(true);
    expect(mixed.reviews.map((review) => 'isSample' in review)).toEqual([false, false]);
    const real = await view([period('r1', '2025-06-30'), period('r2', '2025-12-31')]);
    expect(real.includesSampleData).toBe(false);
    // Fewer than 2 usable reviews: nothing is shown, so nothing is flagged.
    const few = await view([period('s0', '2026-03-31', born('2026-03-31'))]);
    expect(few).toMatchObject({
      notEnoughReviews: true,
      includesSampleData: false,
      periodsText: '',
    });
  });

  it('never counts the Open sample, not even after it closed by itself', async () => {
    const reviews = await shown([
      period('real', '2025-12-31'),
      period('s0', '2026-03-31', born('2026-03-31')),
      period('autoClosed', '2026-03-31', { ...closedOpen, closedAt: '2026-05-01T00:00:00.000Z' }),
    ]);
    expect(Array.isArray(reviews) && reviews.map((r) => r.reviewId)).toEqual(['real', 's0']);
  });

  it('does not need 2 samples: the Open one alone with a real review is not enough', async () => {
    const result = await getCrossPeriodInsights(
      { viewer: hr, range: 'LAST_2_YEARS' },
      makeCrossDependencies([
        period('real', '2025-12-31'),
        period('autoClosed', '2026-03-31', closedOpen),
      ]),
    );
    expect(result).toMatchObject({ ok: true, value: { notEnoughReviews: true, reviews: [] } });
  });

  it('a manager never receives a sample, even if the repository returns one with their people', async () => {
    const reportingToBoss = peopleOf([1, 2, 3], { manager: manager.actorAccountId });
    const reviews = await shown(
      [
        period('real0', '2025-06-30', {}, reportingToBoss),
        period('real1', '2025-12-31', {}, reportingToBoss),
        period('s0', '2026-03-31', born('2026-03-31'), reportingToBoss),
      ],
      manager,
    );
    expect(Array.isArray(reviews) && reviews.map((r) => r.reviewId)).toEqual(['real0', 'real1']);
  });

  it('a manager with only samples is forbidden, as with no reviews', async () => {
    const reportingToBoss = peopleOf([1, 2, 3], { manager: manager.actorAccountId });
    const result = await getCrossPeriodInsights(
      { viewer: manager, range: 'LAST_2_YEARS' },
      makeCrossDependencies([period('s0', '2026-03-31', born('2026-03-31'), reportingToBoss)]),
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
  });

  it('keeps the range: the last 3 reviews can all be samples', async () => {
    const deps = makeCrossDependencies([
      period('real', '2025-03-31'),
      period('s3', '2025-06-30', born('2025-06-30')),
      period('s2', '2025-09-30', born('2025-09-30')),
      period('s1', '2025-12-31', born('2025-12-31')),
      period('s0', '2026-03-31', born('2026-03-31')),
    ]);
    const result = await getCrossPeriodInsights({ viewer: hr, range: 'LAST_3_REVIEWS' }, deps);
    expect(result.ok && result.value.reviews.map((r) => r.reviewId)).toEqual(['s2', 's1', 's0']);
  });

  it('omits a sample without submitted answers', async () => {
    const deps = makeCrossDependencies(
      [
        period('real0', '2025-06-30'),
        period('real1', '2025-12-31'),
        period('s0', '2026-03-31', born('2026-03-31')),
      ],
      { withSubmissions: ['real0', 'real1'] },
    );
    const result = await getCrossPeriodInsights({ viewer: hr, range: 'LAST_2_YEARS' }, deps);
    expect(result.ok && result.value.reviews.map((r) => r.reviewId)).toEqual(['real0', 'real1']);
  });

  it('the themes use the two latest, which can be samples', async () => {
    const deps = makeCrossDependencies([
      period('real', '2025-12-31'),
      period('s1', '2026-03-31', born('2026-03-31'), peopleOf([1, 2, 3])),
      period('s0', '2026-06-30', born('2026-06-30'), peopleOf([4, 5, 6])),
    ]);
    await getCrossPeriodThemes({ viewer: hr, range: 'LAST_2_YEARS' }, deps);
    expect(deps.data.loadReviewsData).toHaveBeenCalledTimes(1);
    expect(deps.data.loadReviewsData).toHaveBeenCalledWith(['s1', 's0']);
  });
});

describe('no query per review in the general insights', () => {
  it('reads participants, questions and answers for all reviews in one call each', async () => {
    const seeds = Array.from({ length: 8 }, (_, index) =>
      period(
        `r${index}`,
        `2025-0${index + 1}-28`,
        index % 2 === 0 ? {} : born(`2025-0${index + 1}-28`),
      ),
    );
    const deps = makeCrossDependencies(seeds);

    const result = await loadCrossPeriodContext({ viewer: hr, range: 'LAST_2_YEARS' }, deps);

    expect(result.ok && result.value.slices).toHaveLength(8);
    expect(deps.participants.listParticipantsByReviews).toHaveBeenCalledTimes(1);
    expect(deps.reviews.listQuestionsByReviews).toHaveBeenCalledTimes(1);
    expect(deps.data.loadReviewsData).toHaveBeenCalledTimes(1);
    expect(deps.presence.listReviewIdsWithSubmissions).toHaveBeenCalledTimes(1);
    expect(deps.participants.listParticipants).not.toHaveBeenCalled();
    expect(deps.reviews.listQuestions).not.toHaveBeenCalled();
    expect(deps.data.loadReviewData).not.toHaveBeenCalled();
  });

  it('loads answers only for the reviews it shows', async () => {
    const deps = makeCrossDependencies([
      period('r0', '2025-03-31'),
      period('r1', '2025-06-30'),
      period('r2', '2025-09-30'),
      period('r3', '2025-12-31'),
    ]);
    await loadCrossPeriodContext({ viewer: hr, range: 'LAST_3_REVIEWS' }, deps);
    expect(deps.data.loadReviewsData).toHaveBeenCalledWith(['r1', 'r2', 'r3']);
  });

  it('loads nothing when there are not enough reviews', async () => {
    const deps = makeCrossDependencies([period('r0', '2025-03-31')]);
    await loadCrossPeriodContext({ viewer: hr, range: 'LAST_3_REVIEWS' }, deps);
    expect(deps.data.loadReviewsData).not.toHaveBeenCalled();
    expect(deps.reviews.listQuestionsByReviews).not.toHaveBeenCalled();
  });
});

describe('anonymity of the general insights with samples (D-03)', () => {
  it('carries no accountId, assignment id or peer label', async () => {
    const result = await getCrossPeriodInsights(
      { viewer: hr, range: 'LAST_2_YEARS' },
      makeCrossDependencies([
        period('s1', '2025-12-31', born('2025-12-31')),
        period('s0', '2026-03-31', born('2026-03-31')),
      ]),
    );
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|asg-|ans-|Peer [ABC]|accountId|assignmentId/);
  });
});

describe('countsInGeneralInsights', () => {
  const sample = (extra: object) => reviewOf('s', '2026-03-31', extra);

  it('tells the Open sample from the ones created Closed by their window', () => {
    expect(isBornClosedSample(sample(born('2026-03-31')))).toBe(true);
    expect(isBornClosedSample(sample(closedOpen))).toBe(false);
    expect(isBornClosedSample(reviewOf('real', '2026-03-31'))).toBe(false);
  });

  it('only counts CLOSED reviews, and samples only for HR admins', () => {
    expect(countsInGeneralInsights(reviewOf('real', '2026-03-31'), manager)).toBe(true);
    expect(countsInGeneralInsights(reviewOf('real', '2026-03-31', { status: 'OPEN' }), hr)).toBe(
      false,
    );
    expect(countsInGeneralInsights(sample(born('2026-03-31')), hr)).toBe(true);
    expect(countsInGeneralInsights(sample(born('2026-03-31')), manager)).toBe(false);
    expect(countsInGeneralInsights(sample(closedOpen), hr)).toBe(false);
  });
});
