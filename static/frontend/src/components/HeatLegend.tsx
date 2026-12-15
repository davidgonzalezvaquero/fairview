import type { RelativeHeatBand } from '@shared/types';
import type { ReactElement } from 'react';
import { ChartLegend } from './ChartLegend';
import { HEAT_FILL, RELATIVE_BAND_LABEL } from './RelativeHeatCell';

const BANDS: readonly RelativeHeatBand[] = ['CLEARLY_LOWER', 'SLIGHTLY_LOWER', 'SIMILAR_OR_HIGHER'];

/** Same fills as `RelativeHeatCell`, drawn with the shared chart legend. */
export const HeatLegend = (): ReactElement => (
  <ChartLegend
    items={BANDS.map((band) => ({ label: RELATIVE_BAND_LABEL[band], color: HEAT_FILL[band] }))}
  />
);
