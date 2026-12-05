import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  list: { margin: token('space.0'), padding: token('space.0'), listStyleType: 'none' },
});

export interface LineLegendItem {
  readonly label: string;
  readonly color: string;
  readonly dashed?: boolean;
}

export interface LineLegendProps {
  readonly items: readonly LineLegendItem[];
}

/** Legend with a short line per series; the colour travels as an SVG attribute. */
export const LineLegend = ({ items }: LineLegendProps): ReactElement => (
  <Box as="ul" xcss={styles.list}>
    <Inline space="space.200" alignBlock="center" shouldWrap>
      {items.map((item) => (
        <Box as="li" key={item.label}>
          <Inline space="space.075" alignBlock="center">
            <svg width="16" height="4" viewBox="0 0 16 4" aria-hidden="true">
              <line
                x1="0"
                y1="2"
                x2="16"
                y2="2"
                stroke={item.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={item.dashed ? '4 3' : undefined}
              />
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
