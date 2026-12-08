import type { Review } from '../../../shared/types';

/** D-07: a sample review is visible only to the person who loaded it; real reviews to everyone. */
export const isReviewVisibleTo = (review: Review, accountId: string): boolean =>
  !review.isSample || review.createdBy === accountId;
