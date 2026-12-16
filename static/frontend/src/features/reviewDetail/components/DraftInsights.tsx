import type { ReactElement } from 'react';

import { AppEmptyState } from '../../../components/AppEmptyState';
import { LaunchReviewButton } from './LaunchReviewButton';

export interface DraftInsightsProps {
  readonly onLaunch?: () => void;
}

/** Texts from the improvement proposals (block 06, Draft empty state). */
export const DraftInsights = ({ onLaunch }: DraftInsightsProps): ReactElement => (
  <AppEmptyState
    illustration="review"
    title="Fair reviews start with real work"
    description="Launch this review and Fairview turns self-reviews, peer reviews and evidence from the Teamwork Graph into insights you can trust. No rankings, no guesswork."
    primaryAction={<LaunchReviewButton onLaunch={onLaunch} />}
  />
);
