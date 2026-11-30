import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  area: { overflowX: 'auto' },
  // Narrow screens: keep columns readable and scroll, instead of splitting words.
  content: { '@media not all and (min-width: 48rem)': { minWidth: '640px' } },
});

export interface ScrollAreaProps {
  readonly children: ReactNode;
}

/** Wide tables scroll inside their card instead of stretching the page. */
export const ScrollArea = ({ children }: ScrollAreaProps): ReactElement => (
  <Box xcss={styles.area}>
    <Box xcss={styles.content}>{children}</Box>
  </Box>
);
