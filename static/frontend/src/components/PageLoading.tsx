import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import Spinner from '@atlaskit/spinner/spinner';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  area: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '240px',
    paddingBlock: token('space.400'),
  },
});

export interface PageLoadingProps {
  /** Read by screen readers; the screen shows only the spinner. */
  readonly label: string;
}

/** Wait for a whole page or tab: one large spinner centred in the area, the same everywhere. */
export const PageLoading = ({ label }: PageLoadingProps): ReactElement => (
  <Box xcss={styles.area}>
    <Spinner size="large" label={label} />
  </Box>
);
