import { invoke } from './prefetchedInvoke';
import type { DeleteReviewRequest, DeleteReviewResponse, Result } from '@shared/types';
import type { ReviewDeleteApi } from '../ports/ReviewDeleteApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeReviewDeleteApi: ReviewDeleteApi = {
  deleteReview: async (request: DeleteReviewRequest): Promise<Result<DeleteReviewResponse>> =>
    unwrapResponse(
      await invoke<DeleteReviewRequest, Result<DeleteReviewResponse>>('deleteReview', request),
    ),
};
