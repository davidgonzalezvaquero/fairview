import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewCompletionView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';

const styles = cssMap({
  kpiRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    '@media not all and (min-width: 48rem)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    gap: token('space.200'),
  },
});

export interface ReviewKpisProps {
  readonly completion: ReviewCompletionView;
}

const Kpi = ({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}): ReactElement => (
  <Card>
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">
        {label}
      </Text>
      <Text weight="bold" size="large">
        {value}
      </Text>
    </Stack>
  </Card>
);

export const ReviewKpis = ({ completion }: ReviewKpisProps): ReactElement => (
  <Box xcss={styles.kpiRow}>
    <Kpi
      label="Reviews completed"
      value={completion.percentage === null ? '—' : `${completion.percentage}%`}
    />
    <Kpi label="Self-reviews" value={`${completion.submittedSelf} / ${completion.expectedSelf}`} />
    <Kpi
      label="Peer reviews"
      value={`${completion.submittedPeers} / ${completion.expectedPeers}`}
    />
    {/* TODO(FV-5): ratings with evidence is only available once answers exist. */}
    <Kpi label="Ratings with evidence" value="0%" />
  </Box>
);
