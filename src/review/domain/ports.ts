import type { Review, ReviewStatus } from '../../shared/types';

export interface ListReviewsQuery {
  readonly status?: ReviewStatus;
}

/** Persistence contract for Review and its Questions. Implemented only by the SQL adapter. */
export interface ReviewRepository {
  listReviews(query?: ListReviewsQuery): Promise<readonly Review[]>;
  getReview(id: string): Promise<Review | null>;
  saveDraft(review: Review): Promise<Review>;
}
