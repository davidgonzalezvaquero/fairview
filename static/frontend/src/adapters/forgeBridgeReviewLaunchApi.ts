import { invoke } from './prefetchedInvoke';
import type { LaunchReviewRequest, LaunchReviewResponse, Result } from '@shared/types';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import { notifyPendingChanged } from './notifyPendingChanged';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeReviewLaunchApi: ReviewLaunchApi = {
  launchReview: async (request: LaunchReviewRequest): Promise<Result<LaunchReviewResponse>> =>
    notifyPendingChanged(
      unwrapResponse(
        await invoke<LaunchReviewRequest, Result<LaunchReviewResponse>>('launchReview', request),
      ),
    ),
};
