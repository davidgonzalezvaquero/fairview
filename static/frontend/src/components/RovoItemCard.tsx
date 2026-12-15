import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  item: {
    minWidth: '0px',
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.150'),
  },
});

export interface RovoItemCardProps {
  readonly children: ReactNode;
}

/** One item inside a `Card tone="rovo"`; nothing is boxed inside it. */
export const RovoItemCard = ({ children }: RovoItemCardProps): ReactElement => (
  <Box xcss={styles.item}>{children}</Box>
);
