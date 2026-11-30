import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { formatValue } from '../../insights/utils/format';

// Brand semantics: self is amber, peers are teal.
const styles = cssMap({
  row: {
    display: 'grid',
    gridTemplateColumns: '80px 1fr 32px',
    alignItems: 'center',
    gap: token('space.100'),
  },
  track: {
    display: 'flex',
    height: '8px',
    overflow: 'hidden',
    borderRadius: token('radius.small'),
    backgroundColor: token('color.background.neutral'),
  },
  SELF: { fill: token('color.chart.orange.bold') },
  PEER: { fill: token('color.chart.teal.bold') },
});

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
    <Box xcss={cx(styles.track, styles[role])}>
      <svg width="100%" height="8" viewBox="0 0 5 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width={value ?? 0} height="1" />
      </svg>
    </Box>
    <Text size="small" weight="bold">
      {formatValue(value)}
    </Text>
  </Box>
);
