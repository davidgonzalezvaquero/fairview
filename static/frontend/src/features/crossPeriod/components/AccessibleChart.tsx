import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReactElement, ReactNode } from 'react';

// Standard screen-reader-only recipe: present in the accessibility tree, invisible on screen.
const styles = cssMap({
  onlyForReaders: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    clipPath: 'inset(50%)',
  },
  frame: { position: 'relative', minWidth: '0px' },
});

export interface AccessibleChartProps {
  /** Short description of what the drawing shows. */
  readonly label: string;
  /** The chart itself (decorative for assistive technology). */
  readonly children: ReactNode;
  /** Equivalent table with the same numbers, only for screen readers. */
  readonly table: ReactNode;
  /** Optional legend, shown above the drawing. */
  readonly legend?: ReactNode;
}

export const AccessibleChart = ({
  label,
  children,
  table,
  legend,
}: AccessibleChartProps): ReactElement => (
  <Box xcss={styles.frame}>
    <Stack space="space.100">
      {legend}
      <div role="img" aria-label={label}>
        {children}
      </div>
    </Stack>
    <Box xcss={styles.onlyForReaders}>{table}</Box>
  </Box>
);
