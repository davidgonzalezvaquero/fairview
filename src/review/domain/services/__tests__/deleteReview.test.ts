import type { Review, ReviewStatus } from '../../../../shared/types';
import type { ReviewDeleteRepository } from '../../ports';
import { deleteReview } from '../deleteReview';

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

const repository = (existing: Review | null, deleted = true): ReviewDeleteRepository => ({
  getReview: jest.fn(async () => existing),
  deleteDraft: jest.fn(async () => deleted),
});

describe('deleteReview', () => {
  it('deletes a Draft and returns its id', async () => {
    const reviews = repository(review('DRAFT'));

    const result = await deleteReview({ reviewId: 'review-1' }, { reviews });

    expect(result).toEqual({ ok: true, value: { reviewId: 'review-1' } });
    expect(reviews.deleteDraft).toHaveBeenCalledWith('review-1');
  });

  it('returns NOT_FOUND when the review does not exist', async () => {
    const reviews = repository(null);

    const result = await deleteReview({ reviewId: 'missing' }, { reviews });

    expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    expect(reviews.deleteDraft).not.toHaveBeenCalled();
  });

  it.each<ReviewStatus>(['OPEN', 'CLOSED'])(
    'rejects a %s review without deleting',
    async (status) => {
      const reviews = repository(review(status));

      const result = await deleteReview({ reviewId: 'review-1' }, { reviews });

      expect(result).toEqual({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Only Draft reviews can be deleted' },
      });
      expect(reviews.deleteDraft).not.toHaveBeenCalled();
    },
  );

  it('rejects when the review stopped being Draft before the delete', async () => {
    const reviews = repository(review('DRAFT'), false);
    jest
      .mocked(reviews.getReview)
      .mockResolvedValueOnce(review('DRAFT'))
      .mockResolvedValueOnce(review('OPEN'));

    const result = await deleteReview({ reviewId: 'review-1' }, { reviews });

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns NOT_FOUND when another delete removed it first', async () => {
    const reviews = repository(review('DRAFT'), false);
    jest
      .mocked(reviews.getReview)
      .mockResolvedValueOnce(review('DRAFT'))
      .mockResolvedValueOnce(null);

    const result = await deleteReview({ reviewId: 'review-1' }, { reviews });

    expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });
});
