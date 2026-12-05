import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  list: { margin: token('space.0'), padding: token('space.0'), listStyleType: 'none' },
});

export interface ChartLegendItem {
  readonly label: string;
  /** A brand hex from `chartColors` (or any valid SVG colour). */
  readonly color: string;
}

export interface ChartLegendProps {
  readonly items: readonly ChartLegendItem[];
}

/** Swatches are SVG so the colour travels as an attribute, with no inline style. */
export const ChartLegend = ({ items }: ChartLegendProps): ReactElement => (
  <Box as="ul" xcss={styles.list}>
    <Inline space="space.200" alignBlock="center" shouldWrap>
      {items.map((item) => (
        <Box as="li" key={item.label}>
          <Inline space="space.075" alignBlock="center">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <rect width="12" height="12" rx="2" fill={item.color} />
            </svg>
            <Text size="small" color="color.text.subtle">
              {item.label}
            </Text>
          </Inline>
        </Box>
      ))}
    </Inline>
  </Box>
);
