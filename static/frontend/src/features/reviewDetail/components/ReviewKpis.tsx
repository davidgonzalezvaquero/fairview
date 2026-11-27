import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewCompletionView } from '@shared/types';
import type { ReactElement } from 'react';

export interface ReviewKpisProps {
  readonly completion: ReviewCompletionView;
}

const Kpi = ({ label, value }: { readonly label: string; readonly value: string }): ReactElement => (
  <Box>
    <Stack space="space.050">
      <Text size="small">{label}</Text>
      <Text weight="bold">{value}</Text>
    </Stack>
  </Box>
);

export const ReviewKpis = ({ completion }: ReviewKpisProps): ReactElement => (
  <Inline space="space.400">
    <Kpi
      label="Reviews completed"
      value={completion.percentage === null ? '—' : `${completion.percentage}%`}
    />
    <Kpi label="Self-reviews" value={`${completion.submittedSelf}/${completion.expectedSelf}`} />
    <Kpi label="Peer reviews" value={`${completion.submittedPeers}/${completion.expectedPeers}`} />
    {/* TODO(FV-5): ratings with evidence is only available once answers exist. */}
    <Kpi label="Ratings with evidence" value="0%" />
  </Inline>
);
