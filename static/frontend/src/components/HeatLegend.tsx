import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { RelativeHeatBand } from '@shared/types';
import type { ReactElement } from 'react';
import { RELATIVE_BAND_LABEL } from './RelativeHeatCell';

const BANDS: readonly RelativeHeatBand[] = ['CLEARLY_LOWER', 'SLIGHTLY_LOWER', 'SIMILAR_OR_HIGHER'];

// Same teal scale as `RelativeHeatCell`; the swatch repeats its colours.
const styles = cssMap({
  swatch: { width: '12px', height: '12px', borderRadius: token('radius.small') },
  CLEARLY_LOWER: { backgroundColor: token('color.background.accent.teal.subtle') },
  SLIGHTLY_LOWER: { backgroundColor: token('color.background.accent.teal.subtlest') },
  SIMILAR_OR_HIGHER: { backgroundColor: token('color.background.neutral') },
});

export const HeatLegend = (): ReactElement => (
  <Inline space="space.200" alignBlock="center" shouldWrap>
    {BANDS.map((band) => (
      <Inline key={band} space="space.075" alignBlock="center">
        <Box xcss={cx(styles.swatch, styles[band])} />
        <Text size="small" color="color.text.subtle">
          {RELATIVE_BAND_LABEL[band]}
        </Text>
      </Inline>
    ))}
  </Inline>
);
