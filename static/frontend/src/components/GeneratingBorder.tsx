import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

// ADS rovo-ui generative border: flat colors with hard edges, clockwise from the top.
const styles = cssMap({
  border: {
    borderWidth: token('border.width.selected'),
    borderStyle: 'solid',
    borderBlockStartColor: token('color.rovo.border.blue'),
    borderInlineEndColor: token('color.rovo.border.purple'),
    borderBlockEndColor: token('color.rovo.border.saffron'),
    borderInlineStartColor: token('color.rovo.border.lime'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.150'),
  },
});

/** Only while Rovo is generating; finished content uses `Card tone="rovo"`. */
export const GeneratingBorder = ({ children }: { readonly children: ReactNode }): ReactElement => (
  <Box xcss={styles.border}>{children}</Box>
);
