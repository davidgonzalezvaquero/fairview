import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  // `overflowX: auto` alone turns `overflowY` into `auto` too (CSS rule), and a 1px overflow then
  // shows a vertical scrollbar on tables that fit.
  area: { overflowX: 'auto', overflowY: 'hidden' },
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
