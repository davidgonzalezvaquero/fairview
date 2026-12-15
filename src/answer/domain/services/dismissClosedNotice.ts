import { err, ok } from '../../../shared/result';
import type { DismissClosedNoticeResponse, IsoDateTime, Result } from '../../../shared/types';
import type { Clock, PendingWorkRepository } from '../ports';

export interface DismissClosedNoticeDependencies {
  readonly pendingWork: PendingWorkRepository;
  readonly clock: Clock;
}

/** Remembers that the actor has seen the closure notice of a review. Idempotent. */
export const dismissClosedNotice = async (
  input: { readonly actorAccountId: string; readonly reviewId: string },
  dependencies: DismissClosedNoticeDependencies,
): Promise<Result<DismissClosedNoticeResponse>> => {
  const reviewId = input.reviewId.trim();
  if (!reviewId) return err('VALIDATION_ERROR', 'A review is required');
  const seenAt: IsoDateTime = dependencies.clock.now();
  await dependencies.pendingWork.dismissClosedReview(input.actorAccountId, reviewId, seenAt);
  return ok({ reviewId });
};
