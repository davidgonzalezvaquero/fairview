import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  // TabPanel is a flex container: grow to use the full width, and leave room under the tabs.
  content: { flexGrow: 1, minWidth: 0, paddingTop: token('space.200') },
});

export const TabContent = ({ children }: { readonly children: ReactNode }): ReactElement => (
  <Box xcss={styles.content}>{children}</Box>
);
