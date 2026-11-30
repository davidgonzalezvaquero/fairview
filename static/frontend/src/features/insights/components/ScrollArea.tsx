import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({ area: { overflowX: 'auto' } });

export interface ScrollAreaProps {
  readonly children: ReactNode;
}

/** Wide tables scroll inside their card instead of stretching the page. */
export const ScrollArea = ({ children }: ScrollAreaProps): ReactElement => (
  <Box xcss={styles.area}>{children}</Box>
);
