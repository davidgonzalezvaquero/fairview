import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { RelativeHeatBand } from '@shared/types';
import type { ReactElement } from 'react';
import { HEAT_FILL, RELATIVE_BAND_LABEL } from './RelativeHeatCell';

const BANDS: readonly RelativeHeatBand[] = ['CLEARLY_LOWER', 'SLIGHTLY_LOWER', 'SIMILAR_OR_HIGHER'];

/** Same fills as `RelativeHeatCell`; the swatch is SVG so the colour travels as an attribute. */
export const HeatLegend = (): ReactElement => (
  <Inline space="space.200" alignBlock="center" shouldWrap>
    {BANDS.map((band) => (
      <Inline key={band} space="space.075" alignBlock="center">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <rect width="12" height="12" rx="2" fill={HEAT_FILL[band]} />
        </svg>
        <Text size="small" color="color.text.subtle">
          {RELATIVE_BAND_LABEL[band]}
        </Text>
      </Inline>
    ))}
  </Inline>
);
