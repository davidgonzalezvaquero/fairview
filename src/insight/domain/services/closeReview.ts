import { err, ok } from '../../../shared/result';
import type { CloseReviewRequest, Result } from '../../../shared/types';
import type { Review } from '../entities';
import type { Clock, InsightReviewRepository } from '../ports';

const notOpen = (): Result<Review> => err('VALIDATION_ERROR', 'Only an open review can be closed');

/** Only the `OPEN -> CLOSED` transition. It never waits for summaries or the LLM. */
export const closeReview = async (
  input: CloseReviewRequest,
  dependencies: { readonly reviews: InsightReviewRepository; readonly clock: Clock },
): Promise<Result<Review>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) return err('NOT_FOUND', 'Review not found');
  if (review.status !== 'OPEN') return notOpen();
  const closedAt = dependencies.clock.now();
  // Conditional update: a concurrent close changes nothing here.
  if (!(await dependencies.reviews.markClosed(review.id, closedAt))) return notOpen();
  return ok({ ...review, status: 'CLOSED', closedAt });
};
