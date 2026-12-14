import { isBornClosedSample } from '../../../../insight/domain/services/countsInGeneralInsights';
import { labelReviewPeriods } from '../../../../shared/labelReviewPeriods';
import { buildSampleReviews } from '../buildSampleReviews';
import { planSampleCalendar } from '../planSampleCalendar';
import { NOW, sequentialIds } from '../__fixtures__/sampleFakes';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / DAY_MS;

const TEAMS = ['team-1', 'team-2'];

const build = () =>
  buildSampleReviews(
    {
      actorAccountId: 'loader',
      teamIds: TEAMS,
      slots: planSampleCalendar(NOW, TEAMS),
      now: NOW,
    },
    sequentialIds(),
  );

describe('buildSampleReviews', () => {
  it('builds one Closed review per slot, with its teams, and 1 Open one with all of them', () => {
    const { closed, open } = build();
    expect(closed).toHaveLength(8);
    expect(closed.every((review) => review.status === 'CLOSED')).toBe(true);
    expect(open).toMatchObject({ status: 'OPEN', teamIds: TEAMS });
    for (const review of [...closed, open]) {
      expect(review).toMatchObject({ isSample: true, createdBy: 'loader' });
    }
    expect(closed.map((review) => review.teamIds.length)).toEqual([2, 2, 1, 2, 2, 1, 1, 1]);
    expect(new Set([...closed, open].map((review) => review.id)).size).toBe(9);
  });

  it('only the Closed ones count as born Closed for Insights across reviews, even once the Open one closes', () => {
    const { closed, open } = build();
    expect(closed.every((review) => isBornClosedSample(review))).toBe(true);
    expect(isBornClosedSample(open)).toBe(false);
    expect(isBornClosedSample({ ...open, status: 'CLOSED', closedAt: NOW })).toBe(false);
  });

  it('takes the period of each slot, in order', () => {
    const { closed } = build();
    expect(closed.map((review) => [review.periodFrom, review.periodTo])).toEqual(
      planSampleCalendar(NOW, TEAMS).map((slot) => [slot.periodFrom, slot.periodTo]),
    );
    for (const review of closed.filter(
      (r) => !r.periodFrom.endsWith('-01-01') || r.periodTo !== '2026-12-31',
    )) {
      expect(daysBetween(review.periodFrom, review.periodTo)).toBe(90);
    }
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

  it('names the Closed reviews with the label of Insights across reviews', () => {
    const { closed, open } = build();
    expect(closed.map((review) => review.name)).toEqual(
      labelReviewPeriods(closed).map(({ label }) => `Sample – ${label}`),
    );
    expect(closed.map((review) => review.name)).toContain('Sample – Year 2026');
    expect(open.name).toBe('Sample – In progress');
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

  it('gives each review the template and one extra question in Collaboration', () => {
    const { closed, open, questions } = build();
    for (const review of [...closed, open]) {
      expect(questions.filter((question) => question.reviewId === review.id)).toHaveLength(6);
    }
    const own = questions.filter((question) => question.reviewId === open.id);
    expect(own.map((question) => question.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(own[5]).toMatchObject({
      competency: 'Collaboration',
      title: "Gives useful and timely feedback on others' work.",
    });
  });
});
