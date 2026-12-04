import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';

const styles = cssMap({
  item: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flexGrow: 1,
    flexBasis: '0%',
    gap: token('space.050'),
    margin: token('space.0'),
  },
  // Brand semantics: peer data is teal in every chart; never red or green.
  chart: { width: '100%', color: token('color.text.accent.teal') },
});

export interface DistributionBarProps {
  readonly rating: Rating;
  readonly count: number;
  /** Largest count of the five bars; it only sets the drawing scale. */
  readonly tallest: number;
}

/** SVG geometry carries the bar height, so no inline styles are needed. */
export const DistributionBar = ({ rating, count, tallest }: DistributionBarProps): ReactElement => {
  const height = (count / tallest) * 100;
  return (
    <Box as="li" xcss={styles.item}>
      <Text size="small" weight="bold">
        {count}
      </Text>
      <Box xcss={styles.chart}>
        <svg
          width="100%"
          height="120"
          viewBox="0 0 1 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="0" y={100 - height} width="1" height={height} fill="currentColor" />
        </svg>
      </Box>
      <Text size="small" color="color.text.subtle">
        {rating}
      </Text>
    </Box>
  );
};
