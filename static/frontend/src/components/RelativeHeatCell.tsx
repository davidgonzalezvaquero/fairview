import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { RelativeHeatBand, RelativeHeatCellView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatSigned, formatValue } from '../features/insights/utils/format';

/** Band names are fixed texts of the heat-map legend and tooltip. */
export const RELATIVE_BAND_LABEL: Readonly<Record<RelativeHeatBand, string>> = {
  CLEARLY_LOWER: 'Clearly lower',
  SLIGHTLY_LOWER: 'Slightly lower',
  SIMILAR_OR_HIGHER: 'Similar or higher',
};

// Teal intensity marks "lower"; never red or green. The delta is always printed too.
const styles = cssMap({
  // Same padding as a regular `td`, so heat rows keep the table's row height.
  cell: { padding: token('space.100'), textAlign: 'center' },
  empty: { color: token('color.text.subtle') },
  CLEARLY_LOWER: {
    backgroundColor: token('color.background.accent.teal.subtle'),
    color: token('color.text'),
  },
  SLIGHTLY_LOWER: { backgroundColor: token('color.background.accent.teal.subtlest') },
  SIMILAR_OR_HIGHER: { backgroundColor: token('color.background.neutral') },
});

export interface RelativeHeatCellProps {
  readonly cell: RelativeHeatCellView | null;
}

/**
 * Render inside a flush `TableRow` cell so neighbours touch. Everything shown comes from the
 * backend: value, delta and band. The band is also written in the tooltip and accessible name.
 */
export const RelativeHeatCell = ({ cell }: RelativeHeatCellProps): ReactElement => {
  if (!cell) {
    return (
      <Box xcss={cx(styles.cell, styles.empty)}>
        <Text color="color.text.subtle">—</Text>
      </Box>
    );
  }
  const band = RELATIVE_BAND_LABEL[cell.band];
  const delta = formatSigned(cell.delta);
  return (
    <Tooltip content={`${band}: ${delta} against the average`}>
      <Box
        xcss={cx(styles.cell, styles[cell.band])}
        role="img"
        aria-label={`${formatValue(cell.value)}, ${band}, ${delta} against the average`}
      >
        <Stack alignInline="center">
          <Text weight="medium">{formatValue(cell.value)}</Text>
          <Text size="small">{delta}</Text>
        </Stack>
      </Box>
    </Tooltip>
  );
};
