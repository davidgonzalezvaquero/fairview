import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { RelativeHeatBand, RelativeHeatCellView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatSigned, formatValue } from '../utils/metricFormat';
import { brand } from './chartTokens';

/** Band names are fixed texts of the heat-map legend and tooltip. */
export const RELATIVE_BAND_LABEL: Readonly<Record<RelativeHeatBand, string>> = {
  CLEARLY_LOWER: 'Clearly lower',
  SLIGHTLY_LOWER: 'Slightly lower',
  SIMILAR_OR_HIGHER: 'Similar or higher',
};

/** Chart fills (brand hex): teal intensity marks "lower"; never red or green. */
export const HEAT_FILL: Readonly<Record<RelativeHeatBand, string>> = {
  CLEARLY_LOWER: brand.teal300,
  SLIGHTLY_LOWER: brand.teal100,
  SIMILAR_OR_HIGHER: brand.neutral,
};

// Hex is not a valid `cssMap` colour, so the fill is an SVG layer behind the text.
const styles = cssMap({
  // Same padding as a regular `td`, so heat rows keep the table's row height.
  cell: { position: 'relative', padding: token('space.100'), textAlign: 'center' },
  empty: { padding: token('space.100'), textAlign: 'center', color: token('color.text.subtle') },
  fill: {
    position: 'absolute',
    top: token('space.0'),
    left: token('space.0'),
    width: '100%',
    height: '100%',
  },
  // Its colour comes from the chart palette (`data-fv-heat`), to contrast with the fill.
  text: { position: 'relative' },
});

export interface RelativeHeatCellProps {
  readonly cell: RelativeHeatCellView | null;
  /** Row and column names for the tooltip, e.g. `Legal Team · Execution`. */
  readonly label?: string;
  /** What the delta is measured against. */
  readonly reference?: string;
}

/**
 * Render inside a flush `TableRow` cell so neighbours touch. Everything shown comes from the
 * backend: value, delta and band. The band is also written in the tooltip and accessible name.
 */
export const RelativeHeatCell = ({
  cell,
  label,
  reference = 'review average',
}: RelativeHeatCellProps): ReactElement => {
  if (!cell) {
    return (
      <Box xcss={styles.empty}>
        <Text color="color.text.subtle">—</Text>
      </Box>
    );
  }
  const band = RELATIVE_BAND_LABEL[cell.band];
  const delta = formatSigned(cell.delta);
  const tip = `${label ? `${label}: ` : ''}${formatValue(cell.value)} (${delta} vs ${reference}) · ${band}`;
  return (
    <Tooltip content={tip}>
      <Box
        xcss={styles.cell}
        role="img"
        aria-label={`${formatValue(cell.value)}, ${band}, ${delta} against the ${reference}`}
      >
        <Box xcss={styles.fill}>
          <svg width="100%" height="100%" aria-hidden="true">
            <rect width="100%" height="100%" fill={HEAT_FILL[cell.band]} />
          </svg>
        </Box>
        <Box xcss={styles.text} data-fv-heat={cell.band}>
          <Stack alignInline="center">
            <Text weight="medium" color="inherit">
              {formatValue(cell.value)}
            </Text>
            <Text size="small" color="inherit">
              {delta}
            </Text>
          </Stack>
        </Box>
      </Box>
    </Tooltip>
  );
};
