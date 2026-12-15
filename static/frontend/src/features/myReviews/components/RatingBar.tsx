import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { chartColors } from '../../../components/chartTokens';
import { formatValue } from '../../../utils/metricFormat';

// Brand semantics: self is amber, peers are teal, the track is neutral (chart hex via SVG).
const styles = cssMap({
  row: {
    display: 'grid',
    gridTemplateColumns: '80px 1fr 32px',
    alignItems: 'center',
    gap: token('space.100'),
  },
});

const FILL = { SELF: chartColors.self, PEER: chartColors.peers } as const;

export interface RatingBarProps {
  readonly role: 'SELF' | 'PEER';
  readonly label: string;
  /** On the 1 to 5 scale. Null paints a dash and an empty bar. */
  readonly value: number | null;
}

/** The value is written next to the bar; the drawing is decorative. SVG avoids inline styles. */
export const RatingBar = ({ role, label, value }: RatingBarProps): ReactElement => (
  <Box xcss={styles.row}>
    <Text size="small" color="color.text.subtle">
      {label}
    </Text>
    <Tooltip content={`${label}: ${formatValue(value)}`}>
      <svg width="100%" height="8" viewBox="0 0 5 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width="5" height="1" fill={chartColors.track} />
        <rect width={value ?? 0} height="1" fill={FILL[role]} />
      </svg>
    </Tooltip>
    <Text size="small" weight="bold">
      {formatValue(value)}
    </Text>
  </Box>
);
