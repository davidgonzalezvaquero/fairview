import type { Review, ReviewStatus } from '../../../../shared/types';
import type { Clock, ReviewLaunchRepository } from '../../ports';
import { launchReview, type LaunchReviewDependencies } from '../launchReview';

const NOW = '2027-04-01T09:00:00.000Z';
const clock: Clock = { now: () => NOW };

const review = (status: ReviewStatus): Review => ({
  id: 'review-1',
  name: 'Q1 2027 Performance Review',
  status,
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
});

const people = (
  selfIds: readonly string[] = ['acc-a', 'acc-b'],
): Pick<LaunchReviewDependencies, 'participants' | 'assignments'> => ({
  participants: {
    listParticipants: async () =>
      ['acc-a', 'acc-b'].map((accountId) => ({
        reviewId: 'review-1',
        accountId,
        teamId: 'team-1',
      })),
  },
  assignments: { listSelfRevieweeIds: async () => selfIds },
});

const repository = (existing: Review | null, changed = true): ReviewLaunchRepository => ({
  getReview: jest.fn(async () => existing),
  markLaunched: jest.fn(async () => changed),
});

describe('launchReview', () => {
  it('opens a Draft and sets launchedAt', async () => {
    const reviews = repository(review('DRAFT'));

    const result = await launchReview({ reviewId: 'review-1' }, { reviews, clock, ...people() });

    expect(result).toEqual({
      ok: true,
      value: { ...review('DRAFT'), status: 'OPEN', launchedAt: NOW },
    });
    expect(reviews.markLaunched).toHaveBeenCalledWith('review-1', NOW);
  });

  it('returns NOT_FOUND when the review does not exist', async () => {
    const reviews = repository(null);

    const result = await launchReview({ reviewId: 'missing' }, { reviews, clock, ...people() });

    expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    expect(reviews.markLaunched).not.toHaveBeenCalled();
  });

  it.each<ReviewStatus>(['OPEN', 'CLOSED'])(
    'rejects a %s review without writing',
    async (status) => {
      const reviews = repository(review(status));

      const result = await launchReview({ reviewId: 'review-1' }, { reviews, clock, ...people() });

      expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
      expect(reviews.markLaunched).not.toHaveBeenCalled();
    },
  );

  it.each([[[]], [['acc-a']]])(
    'rejects incomplete assignments %j without launching',
    async (selfIds: string[]) => {
      const reviews = repository(review('DRAFT'));

      const result = await launchReview(
        { reviewId: 'review-1' },
        { reviews, clock, ...people(selfIds) },
      );

      expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
      expect(reviews.markLaunched).not.toHaveBeenCalled();
    },
  );

  it('rejects when the review stopped being Draft before the write', async () => {
    const reviews = repository(review('DRAFT'), false);
    jest
      .mocked(reviews.getReview)
      .mockResolvedValueOnce(review('DRAFT'))
      .mockResolvedValueOnce(review('OPEN'));

    const result = await launchReview({ reviewId: 'review-1' }, { reviews, clock, ...people() });

    expect(result).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Only Draft reviews can be launched' },
    });
  });

  it('asks to save again when a Draft save emptied the assignments before the write', async () => {
    const reviews = repository(review('DRAFT'), false);

    const result = await launchReview({ reviewId: 'review-1' }, { reviews, clock, ...people() });

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Assignments are incomplete. Save the draft again before launching.',
      },
    });
  });
});
