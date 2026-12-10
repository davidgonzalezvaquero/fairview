import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  track: {
    width: '80px',
    flexShrink: 0,
    height: '6px',
    overflow: 'hidden',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
  },
});

export interface CompletionBarProps {
  readonly reviewName: string;
  /** From the backend; null when there is nothing to complete yet. */
  readonly percentage: number | null;
}

/**
 * Blue while in progress, green once it reaches 100 % (improvement proposals, block 02).
 * ADS `ProgressBar` has no blue appearance any more (its default is dark neutral), so the bar
 * is drawn with ADS tokens; SVG geometry carries the width, so no inline styles are needed.
 */
export const CompletionBar = ({ reviewName, percentage }: CompletionBarProps): ReactElement => {
  if (percentage === null) return <Text>—</Text>;
  const value = Math.min(100, Math.max(0, percentage));
  const fill =
    value >= 100 ? token('color.background.success.bold') : token('color.background.brand.bold');
  return (
    <Inline space="space.100" alignBlock="center">
      <Box
        xcss={styles.track}
        role="progressbar"
        aria-label={`${reviewName} completed`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <svg
          display="block"
          width="100%"
          height="6"
          viewBox="0 0 100 1"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="0" y="0" width={value} height="1" fill={fill} />
        </svg>
      </Box>
      <Text>{percentage}%</Text>
    </Inline>
  );
};
