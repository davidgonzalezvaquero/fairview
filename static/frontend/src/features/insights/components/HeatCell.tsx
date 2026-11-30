import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { HeatCellView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatValue } from '../utils/format';

const styles = cssMap({
  cell: { borderRadius: token('radius.small'), padding: token('space.100'), textAlign: 'center' },
  LOW: { backgroundColor: token('color.background.danger') },
  FAIR: { backgroundColor: token('color.background.warning') },
  GOOD: { backgroundColor: token('color.background.information') },
  HIGH: { backgroundColor: token('color.background.success') },
});

/** The band comes from the backend; the number is always printed, so colour is not the only cue. */
export const HeatCell = ({ cell }: { readonly cell: HeatCellView | null }): ReactElement => (
  <Box xcss={cx(styles.cell, cell && styles[cell.band])}>
    <Text weight="medium">{formatValue(cell?.value ?? null)}</Text>
  </Box>
);
