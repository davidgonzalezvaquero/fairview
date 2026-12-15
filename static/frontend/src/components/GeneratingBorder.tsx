import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import { keyframes } from '@compiled/react';
import type { ReactElement, ReactNode } from 'react';

// ADS rovo-ui generative border: flat Rovo colors with hard edges, clockwise blue, purple,
// saffron and lime, animated while Rovo generates. A conic layer spins behind the content and
// the outer box clips it, so only a 2px ring shows.
const spin = keyframes({
  from: { transform: 'translate(-50%, -50%) rotate(0turn)' },
  to: { transform: 'translate(-50%, -50%) rotate(1turn)' },
});

const styles = cssMap({
  frame: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: token('radius.large'),
    padding: token('space.025'),
  },
  ring: {
    position: 'absolute',
    insetBlockStart: '50%',
    insetInlineStart: '50%',
    width: '150%',
    aspectRatio: '1 / 1',
    transform: 'translate(-50%, -50%)',
    backgroundImage: `conic-gradient(from -45deg, ${token('color.rovo.border.blue')} 0 25%, ${token('color.rovo.border.purple')} 25% 50%, ${token('color.rovo.border.saffron')} 50% 75%, ${token('color.rovo.border.lime')} 75% 100%)`,
    animationName: spin,
    animationDuration: '3s',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    '@media (prefers-reduced-motion: reduce)': {
      animationName: 'none',
    },
  },
  surface: {
    position: 'relative',
    borderRadius: token('radius.medium'),
    backgroundColor: token('elevation.surface'),
  },
  content: {
    borderRadius: token('radius.medium'),
    backgroundColor: token('color.background.discovery'),
  },
  notice: {
    padding: token('space.150'),
  },
  card: {
    padding: token('space.200'),
  },
});

export interface GeneratingBorderProps {
  /** `notice` for status banners, `card` for a `Card tone="generating"`. */
  readonly size?: 'notice' | 'card';
  readonly children: ReactNode;
}

/**
 * The single generative border of the app: use it (or `Card tone="generating"`, which wraps it)
 * only while Rovo is generating; finished content uses `Card tone="rovo"`.
 */
export const GeneratingBorder = ({
  size = 'notice',
  children,
}: GeneratingBorderProps): ReactElement => (
  <Box xcss={styles.frame}>
    <Box xcss={styles.ring} aria-hidden />
    <Box xcss={styles.surface}>
      <Box xcss={cx(styles.content, styles[size])}>{children}</Box>
    </Box>
  </Box>
);
