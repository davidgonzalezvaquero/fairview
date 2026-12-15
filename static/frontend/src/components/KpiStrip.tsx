import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  row: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: token('space.200'),
  },
  // Four or five history bars: each period label needs about 50 px.
  medium: { gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' },
  // Six or more bars need about 350 px per tile: one, two or four across, never three and one.
  wide: {
    gridTemplateColumns: 'minmax(0, 1fr)',
    '@media (min-width: 48rem)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    '@media (min-width: 110.5rem)': { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
  },
});

/** How wide each tile must stay: tiles with more history bars move to fewer per row. */
export type KpiStripWidth = 'narrow' | 'medium' | 'wide';

export interface KpiStripProps {
  readonly children: ReactNode;
  readonly tileWidth?: KpiStripWidth;
}

/** Row of `KpiTile`s: four across, fewer on narrow screens or when tiles need more room. */
export const KpiStrip = ({ children, tileWidth = 'narrow' }: KpiStripProps): ReactElement => (
  <Box
    xcss={cx(
      styles.row,
      tileWidth === 'medium' && styles.medium,
      tileWidth === 'wide' && styles.wide,
    )}
  >
    {children}
  </Box>
);
