import { isBornClosedSample } from '../../../../insight/domain/services/countsInGeneralInsights';
import { buildSampleReviews } from '../buildSampleReviews';
import { NOW, sequentialIds } from '../__fixtures__/sampleFakes';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / DAY_MS;

const build = () =>
  buildSampleReviews(
    { actorAccountId: 'loader', teamId: 'team-1', teamName: 'Platform', now: NOW },
    sequentialIds(),
  );

describe('buildSampleReviews', () => {
  it('builds 4 Closed reviews and 1 Open one, all samples owned by the loader', () => {
    const { closed, open } = build();
    expect(closed).toHaveLength(4);
    expect(closed.every((review) => review.status === 'CLOSED')).toBe(true);
    expect(open.status).toBe('OPEN');
    for (const review of [...closed, open]) {
      expect(review).toMatchObject({ isSample: true, createdBy: 'loader', teamIds: ['team-1'] });
    }
    expect(new Set([...closed, open].map((review) => review.id)).size).toBe(5);
  });

  it('only the Closed ones count as born Closed for Insights across reviews, even once the Open one closes', () => {
    const { closed, open } = build();
    expect(closed.every((review) => isBornClosedSample(review))).toBe(true);
    expect(isBornClosedSample(open)).toBe(false);
    expect(isBornClosedSample({ ...open, status: 'CLOSED', closedAt: NOW })).toBe(false);
  });

  it('periods go back 90 days from today, contiguous, with no shared day', () => {
    const { closed } = build();
    expect(closed.map((review) => [review.periodFrom, review.periodTo])).toEqual([
      ['2027-01-01', '2027-04-01'],
      ['2026-10-02', '2026-12-31'],
      ['2026-07-03', '2026-10-01'],
      ['2026-04-03', '2026-07-02'],
    ]);
    closed.forEach((review, k) => {
      expect(daysBetween(review.periodFrom, review.periodTo)).toBe(90);
      const older = closed[k + 1];
      if (older) expect(daysBetween(older.periodTo, review.periodFrom)).toBe(1);
    });
  });

  it('each window is inside its period and already over; closedAt is now', () => {
    for (const review of build().closed) {
      expect(review.windowOpens >= review.periodFrom).toBe(true);
      expect(review.windowCloses < review.periodTo).toBe(true);
      expect(daysBetween(review.windowOpens, review.periodTo)).toBe(14);
      expect(daysBetween(review.windowCloses, review.periodTo)).toBe(7);
      expect(review.launchedAt).toBe(review.windowOpens);
      expect(review.closedAt).toBe(NOW);
    }
  });

  it('names the Closed reviews with the months of their period and the Open one In progress', () => {
    const { closed, open } = build();
    expect(closed.map((review) => review.name)).toEqual([
      'Sample – Platform – Jan–Apr 2027',
      'Sample – Platform – Oct–Dec 2026',
      'Sample – Platform – Jul–Oct 2026',
      'Sample – Platform – Apr–Jul 2026',
    ]);
    expect(open.name).toBe('Sample – Platform – In progress');
  });

  it('the Open review keeps today as period end and a 30 day window opening today', () => {
    const { open } = build();
    expect(open).toMatchObject({
      periodFrom: '2027-01-01',
      periodTo: '2027-04-01',
      windowOpens: '2027-04-01',
      windowCloses: '2027-05-01',
      launchedAt: NOW,
    });
    expect(open.closedAt).toBeUndefined();
  });

  it('gives each of the 5 reviews its 5 questions', () => {
    const { closed, open, questions } = build();
    for (const review of [...closed, open]) {
      expect(questions.filter((question) => question.reviewId === review.id)).toHaveLength(5);
    }
  });
});
