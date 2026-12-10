import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  row: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: token('space.200'),
  },
});

export interface KpiStripProps {
  readonly children: ReactNode;
}

/** Row of `KpiTile`s: four across, fewer on narrow screens. */
export const KpiStrip = ({ children }: KpiStripProps): ReactElement => (
  <Box xcss={styles.row}>{children}</Box>
);
