import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';
import { brand } from '../../../components/chartTokens';

const styles = cssMap({
  item: {
    display: 'flex',
    flexDirection: 'column',
    // Stretch, not center: the Tooltip wrapper div around the bar must take the column width.
    alignItems: 'stretch',
    textAlign: 'center',
    justifyContent: 'flex-end',
    flexGrow: 1,
    flexBasis: '0%',
    minWidth: '0px',
    gap: token('space.050'),
    margin: token('space.0'),
  },
  chart: { width: '100%' },
  label: { textAlign: 'center', overflowWrap: 'normal', wordBreak: 'normal' },
});

/** Labels of the five ratings, as in the wireframe. */
export const RATING_LABEL: Readonly<Record<Rating, string>> = {
  1: '1 · Far below',
  2: '2 · Below',
  3: '3 · Meets',
  4: '4 · Above',
  5: '5 · Far above',
};

/** Text under the number, which wraps only between words. */
const RATING_TEXT: Readonly<Record<Rating, string>> = {
  1: 'Far below',
  2: 'Below',
  3: 'Meets',
  4: 'Above',
  5: 'Far above',
};

const EXTREMES: ReadonlySet<Rating> = new Set<Rating>([1, 5]);

export interface DistributionBarProps {
  readonly rating: Rating;
  readonly count: number;
  /** Largest count of the five bars; it only sets the drawing scale. */
  readonly tallest: number;
}

/** SVG geometry carries the bar height and fill, so no inline styles are needed. */
export const DistributionBar = ({ rating, count, tallest }: DistributionBarProps): ReactElement => {
  const height = (count / tallest) * 100;
  return (
    <Box as="li" xcss={styles.item} aria-label={`${RATING_LABEL[rating]}: ${count}`}>
      <Text size="small" weight="bold">
        {count}
      </Text>
      <Tooltip content={`${count} ${count === 1 ? 'person' : 'people'} · ${RATING_LABEL[rating]}`}>
        <Box xcss={styles.chart}>
          <svg
            width="100%"
            height="140"
            viewBox="0 0 1 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect
              x="0"
              y={100 - height}
              width="1"
              height={height}
              fill={EXTREMES.has(rating) ? brand.teal700 : brand.fairTeal}
            />
          </svg>
        </Box>
      </Tooltip>
      <Box xcss={styles.label} aria-hidden="true">
        <Text size="small" color="color.text.subtle">
          {rating}
        </Text>
        <br />
        <Text size="small" color="color.text.subtle">
          {RATING_TEXT[rating]}
        </Text>
      </Box>
    </Box>
  );
};
