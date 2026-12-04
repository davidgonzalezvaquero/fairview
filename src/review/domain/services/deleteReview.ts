import type { DeleteReviewRequest, DeleteReviewResponse, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { ReviewDeleteRepository } from '../ports';

export interface DeleteReviewDependencies {
  readonly reviews: ReviewDeleteRepository;
}

const NOT_DRAFT_MESSAGE = 'Only Draft reviews can be deleted';

/** Deletes a Draft review and its dependants. Permissions are checked by the resolver. */
export const deleteReview = async (
  input: DeleteReviewRequest,
  dependencies: DeleteReviewDependencies,
): Promise<Result<DeleteReviewResponse>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) {
    return err('NOT_FOUND', 'Review not found');
  }
  if (review.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', NOT_DRAFT_MESSAGE);
  }

  // deleteDraft re-checks Draft atomically: a launch may have landed since the read.
  const deleted = await dependencies.reviews.deleteDraft(review.id);
  if (!deleted) {
    const current = await dependencies.reviews.getReview(review.id);
    return current
      ? err('VALIDATION_ERROR', NOT_DRAFT_MESSAGE)
      : err('NOT_FOUND', 'Review not found');
  }
  return ok({ reviewId: review.id });
};
