import { countMyPendingReviews } from '../countMyPendingReviews';
import { dismissClosedNotice } from '../dismissClosedNotice';
import { listClosedReviewNotices } from '../listClosedReviewNotices';
import type { PendingWorkRepository } from '../../ports';

const makeRepository = (): jest.Mocked<PendingWorkRepository> => ({
  countPending: jest.fn<Promise<number>, [string]>(async () => 4),
  listUndismissedClosedReviews: jest.fn<
    ReturnType<PendingWorkRepository['listUndismissedClosedReviews']>,
    [string]
  >(async () => [{ reviewId: 'r1', reviewName: '2026 year-end review' }]),
  dismissClosedReview: jest.fn<Promise<void>, [string, string, string]>(async () => undefined),
});

describe('pending work use cases', () => {
  it('counts the pending tasks of the actor only', async () => {
    const pendingWork = makeRepository();

    await expect(
      countMyPendingReviews({ actorAccountId: 'acc-me' }, { pendingWork }),
    ).resolves.toBe(4);
    expect(pendingWork.countPending).toHaveBeenCalledWith('acc-me');
  });

  it('lists closed reviews with a notice not yet dismissed, with name and id only', async () => {
    const pendingWork = makeRepository();

    const notices = await listClosedReviewNotices({ actorAccountId: 'acc-me' }, { pendingWork });

    expect(notices).toEqual([{ reviewId: 'r1', reviewName: '2026 year-end review' }]);
    expect(pendingWork.listUndismissedClosedReviews).toHaveBeenCalledWith('acc-me');
  });

  it('stores that the actor saw the notice', async () => {
    const pendingWork = makeRepository();
    const clock = { now: () => '2026-12-05T10:00:00.000Z' };

    const result = await dismissClosedNotice(
      { actorAccountId: 'acc-me', reviewId: ' r1 ' },
      { pendingWork, clock },
    );

    expect(result).toEqual({ ok: true, value: { reviewId: 'r1' } });
    expect(pendingWork.dismissClosedReview).toHaveBeenCalledWith(
      'acc-me',
      'r1',
      '2026-12-05T10:00:00.000Z',
    );
  });

  it('rejects an empty review id without writing', async () => {
    const pendingWork = makeRepository();
    const clock = { now: () => '2026-12-05T10:00:00.000Z' };

    const result = await dismissClosedNotice(
      { actorAccountId: 'acc-me', reviewId: '  ' },
      { pendingWork, clock },
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(pendingWork.dismissClosedReview).not.toHaveBeenCalled();
  });
});
