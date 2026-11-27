import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

// Compiled only extracts cssMap rules used in the same file: keep styles next to their component.
const styles = cssMap({
  card: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.200'),
  },
});

export interface CardProps {
  readonly children: ReactNode;
}

/** White surface with border and radius, as in the wireframe cards. */
export const Card = ({ children }: CardProps): ReactElement => (
  <Box xcss={styles.card}>{children}</Box>
);
