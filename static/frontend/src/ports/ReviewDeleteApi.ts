import type { DeleteReviewRequest, DeleteReviewResponse, Result } from '@shared/types';

/** Frontend port for deleting a Draft review. Implementations live in `adapters`. */
export interface ReviewDeleteApi {
  deleteReview(request: DeleteReviewRequest): Promise<Result<DeleteReviewResponse>>;
}
