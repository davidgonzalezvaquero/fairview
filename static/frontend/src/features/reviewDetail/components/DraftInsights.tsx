import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';

import { LaunchReviewButton } from './LaunchReviewButton';

export interface DraftInsightsProps {
  readonly onLaunch?: () => void;
}

export const DraftInsights = ({ onLaunch }: DraftInsightsProps): ReactElement => (
  <Stack space="space.100" alignInline="start">
    <Text weight="bold">No insights yet</Text>
    <Text>
      Launch the review to add each self-review and assigned peer review to My reviews.
    </Text>
    <LaunchReviewButton onLaunch={onLaunch} />
  </Stack>
);
