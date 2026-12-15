import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  track: {
    width: '64px',
    height: '6px',
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
  },
});

export interface PeerReviewProgressProps {
  readonly submitted: number;
  readonly expected: number;
}

/**
 * `1 of 3` and a small bar. Blue while in progress, green when every expected review is in.
 * ADS `ProgressBar` has no blue appearance any more, so it is drawn with ADS tokens in SVG
 * (see CompletionBar); the geometry carries the width, so no inline styles are needed.
 */
export const PeerReviewProgress = ({
  submitted,
  expected,
}: PeerReviewProgressProps): ReactElement => {
  if (expected === 0) return <Text>—</Text>;
  const value = Math.min(100, Math.round((submitted / expected) * 100));
  const fill =
    value >= 100 ? token('color.background.success.bold') : token('color.background.brand.bold');
  return (
    <Inline space="space.100" alignBlock="center">
      <Text>{`${submitted} of ${expected}`}</Text>
      <Box
        xcss={styles.track}
        role="progressbar"
        aria-label="Peer reviews submitted"
        aria-valuemin={0}
        aria-valuemax={expected}
        aria-valuenow={submitted}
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
    </Inline>
  );
};
