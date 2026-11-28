import { forgeBridgeAssessmentApi } from '../adapters/forgeBridgeAssessmentApi';
import { forgeBridgeFairviewApi } from '../adapters/forgeBridgeFairviewApi';
import { forgeBridgeReviewLaunchApi } from '../adapters/forgeBridgeReviewLaunchApi';
import type { AssessmentApi } from '../ports/AssessmentApi';
import type { FairviewApi } from '../ports/FairviewApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';

export interface AppDependencies {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly assessmentApi: AssessmentApi;
}

/** Frontend composition root: components receive ports, never adapters directly. */
export const dependencies: AppDependencies = {
  api: forgeBridgeFairviewApi,
  launchApi: forgeBridgeReviewLaunchApi,
  assessmentApi: forgeBridgeAssessmentApi,
};
