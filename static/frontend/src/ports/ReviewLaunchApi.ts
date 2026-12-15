import type { LaunchReviewRequest, LaunchReviewResponse, Result } from '@shared/types';

/** Frontend port for launching a review. Implementations live in `adapters`. */
export interface ReviewLaunchApi {
  launchReview(request: LaunchReviewRequest): Promise<Result<LaunchReviewResponse>>;
}
