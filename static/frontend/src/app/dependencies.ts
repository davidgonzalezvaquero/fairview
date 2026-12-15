import { forgeBridgeAssessmentApi } from '../adapters/forgeBridgeAssessmentApi';
import { forgeBridgeCrossPeriodApi } from '../adapters/forgeBridgeCrossPeriodApi';
import { forgeBridgeEvidenceApi } from '../adapters/forgeBridgeEvidenceApi';
import { forgeBridgeOpenExternalUrl } from '../adapters/forgeBridgeExternalLink';
import { forgeBridgeFairviewApi } from '../adapters/forgeBridgeFairviewApi';
import { forgeBridgeInsightsApi } from '../adapters/forgeBridgeInsightsApi';
import { forgeBridgeMyResultsApi } from '../adapters/forgeBridgeMyResultsApi';
import { forgeBridgeNavigation } from '../adapters/forgeBridgeNavigation';
import { forgeBridgeReviewDeleteApi } from '../adapters/forgeBridgeReviewDeleteApi';
import { forgeBridgeReviewLaunchApi } from '../adapters/forgeBridgeReviewLaunchApi';
import { forgeBridgeSampleDataApi } from '../adapters/forgeBridgeSampleDataApi';
import { forgeBridgeSettingsApi } from '../adapters/forgeBridgeSettingsApi';
import type { AssessmentApi } from '../ports/AssessmentApi';
import type { CrossPeriodInsightsApi } from '../ports/CrossPeriodInsightsApi';
import type { EvidenceApi } from '../ports/EvidenceApi';
import type { OpenExternalUrl } from '../ports/ExternalLinkPort';
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { MyResultsApi } from '../ports/MyResultsApi';
import type { NavigationPort } from '../ports/NavigationPort';
import type { ReviewDeleteApi } from '../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import type { SampleDataApi } from '../ports/SampleDataApi';
import type { SettingsApi } from '../ports/SettingsApi';

/** Every port the screens need, passed to `App` whole. */
export interface AppDependencies {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly assessmentApi: AssessmentApi;
  readonly evidenceApi: EvidenceApi;
  readonly insightsApi: InsightsApi;
  readonly crossPeriodApi: CrossPeriodInsightsApi;
  readonly myResultsApi: MyResultsApi;
  readonly settingsApi: SettingsApi;
  readonly sampleDataApi: SampleDataApi;
  readonly navigationPort: NavigationPort;
  readonly openExternalUrl: OpenExternalUrl;
}

/** Frontend composition root: components receive ports, never adapters directly. */
export const dependencies: AppDependencies = {
  api: forgeBridgeFairviewApi,
  launchApi: forgeBridgeReviewLaunchApi,
  deleteApi: forgeBridgeReviewDeleteApi,
  assessmentApi: forgeBridgeAssessmentApi,
  evidenceApi: forgeBridgeEvidenceApi,
  insightsApi: forgeBridgeInsightsApi,
  crossPeriodApi: forgeBridgeCrossPeriodApi,
  myResultsApi: forgeBridgeMyResultsApi,
  settingsApi: forgeBridgeSettingsApi,
  sampleDataApi: forgeBridgeSampleDataApi,
  navigationPort: forgeBridgeNavigation,
  openExternalUrl: forgeBridgeOpenExternalUrl,
};
