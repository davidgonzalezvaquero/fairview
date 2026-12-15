import { guardHrAdmin } from '../../../identity/resolvers/guardHrAdmin';
import { err, ok } from '../../../shared/result';
import type { Review } from '../../../shared/types';
import { sqlReviewDeleteRepository } from '../../infrastructure/sqlReviewRepository';
import { handler } from '../deleteReview';

jest.mock('../../../identity/resolvers/guardHrAdmin', () => ({ guardHrAdmin: jest.fn() }));
jest.mock('../../infrastructure/sqlReviewRepository', () => ({
  sqlReviewDeleteRepository: { getReview: jest.fn(), deleteDraft: jest.fn() },
}));

const review: Review = {
  id: 'review-1',
  name: 'Q1',
  status: 'DRAFT',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
};

const invoke = async (payload: unknown = { reviewId: 'review-1' }): Promise<unknown> =>
  handler({
    call: { functionKey: 'deleteReview', payload },
    context: {},
  } as Parameters<typeof handler>[0]);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(guardHrAdmin).mockResolvedValue(ok({ accountId: 'acc-hr', groups: [] }));
  jest.mocked(sqlReviewDeleteRepository.getReview).mockResolvedValue(review);
  jest.mocked(sqlReviewDeleteRepository.deleteDraft).mockResolvedValue(true);
});
afterEach(() => jest.restoreAllMocks());

describe('deleteReview resolver', () => {
  it('denies a non HR admin without deleting', async () => {
    jest
      .mocked(guardHrAdmin)
      .mockResolvedValue(err('FORBIDDEN', 'Only HR admins can manage reviews'));

    await expect(invoke()).resolves.toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlReviewDeleteRepository.deleteDraft).not.toHaveBeenCalled();
  });

  it('rejects an invalid payload', async () => {
    await expect(invoke({})).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('returns the deleted review id', async () => {
    await expect(invoke()).resolves.toEqual({ ok: true, value: { reviewId: 'review-1' } });
  });

  it('returns err instead of throwing when an adapter fails', async () => {
    jest.mocked(sqlReviewDeleteRepository.deleteDraft).mockRejectedValue(new Error('SQL failed'));

    await expect(invoke()).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });
});
