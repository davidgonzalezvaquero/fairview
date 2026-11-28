import type { LaunchReviewRequest, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Review } from '../entities';
import type { Clock, ReviewLaunchRepository } from '../ports';

export interface LaunchReviewDependencies {
  readonly reviews: ReviewLaunchRepository;
  readonly clock: Clock;
}

const NOT_DRAFT_MESSAGE = 'Only Draft reviews can be launched';

/** Draft -> Open, once. Permissions are checked by the resolver. */
export const launchReview = async (
  input: LaunchReviewRequest,
  dependencies: LaunchReviewDependencies,
): Promise<Result<Review>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) {
    return err('NOT_FOUND', 'Review not found');
  }
  if (review.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', NOT_DRAFT_MESSAGE);
  }

  const launchedAt = dependencies.clock.now();
  const launched = await dependencies.reviews.markLaunched(review.id, launchedAt);
  if (!launched) {
    return err('VALIDATION_ERROR', NOT_DRAFT_MESSAGE);
  }

  return ok({ ...review, status: 'OPEN', launchedAt });
};
