import { invoke } from '@forge/bridge';
import type { LaunchReviewRequest, LaunchReviewResponse, Result } from '@shared/types';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeReviewLaunchApi: ReviewLaunchApi = {
  launchReview: async (request: LaunchReviewRequest): Promise<Result<LaunchReviewResponse>> =>
    unwrapResponse(
      await invoke<LaunchReviewRequest, Result<LaunchReviewResponse>>('launchReview', request),
    ),
};
