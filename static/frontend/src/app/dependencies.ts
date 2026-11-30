import { forgeBridgeAssessmentApi } from '../adapters/forgeBridgeAssessmentApi';
import { forgeBridgeEvidenceApi } from '../adapters/forgeBridgeEvidenceApi';
import { forgeBridgeFairviewApi } from '../adapters/forgeBridgeFairviewApi';
import { forgeBridgeInsightsApi } from '../adapters/forgeBridgeInsightsApi';
import { forgeBridgeReviewLaunchApi } from '../adapters/forgeBridgeReviewLaunchApi';
import type { AssessmentApi } from '../ports/AssessmentApi';
import type { EvidenceApi } from '../ports/EvidenceApi';
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';

export interface AppDependencies {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly assessmentApi: AssessmentApi;
  readonly evidenceApi: EvidenceApi;
  readonly insightsApi: InsightsApi;
}

/** Frontend composition root: components receive ports, never adapters directly. */
export const dependencies: AppDependencies = {
  api: forgeBridgeFairviewApi,
  launchApi: forgeBridgeReviewLaunchApi,
  assessmentApi: forgeBridgeAssessmentApi,
  evidenceApi: forgeBridgeEvidenceApi,
  insightsApi: forgeBridgeInsightsApi,
};
