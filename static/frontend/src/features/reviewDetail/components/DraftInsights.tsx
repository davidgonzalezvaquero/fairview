import EmptyState from '@atlaskit/empty-state';
import type { ReactElement } from 'react';

import illustration from '../../../assets/fairview-empty-review.svg';
import { LaunchReviewButton } from './LaunchReviewButton';

export interface DraftInsightsProps {
  readonly onLaunch?: () => void;
}

/** Texts and illustration from the improvement proposals (block 06, Draft empty state). */
export const DraftInsights = ({ onLaunch }: DraftInsightsProps): ReactElement => (
  <EmptyState
    header="Fair reviews start with real work"
    headingLevel={2}
    description="Launch this review and Fairview turns self-reviews, peer reviews and evidence from the Teamwork Graph into insights you can trust. No rankings, no guesswork."
    imageUrl={illustration}
    maxImageWidth={320}
    primaryAction={<LaunchReviewButton onLaunch={onLaunch} />}
  />
);
