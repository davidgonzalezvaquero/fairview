import { cssMap } from '@atlaskit/css';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { brand } from './chartTokens';

const styles = cssMap({
  list: { margin: token('space.0'), padding: token('space.0'), listStyleType: 'none' },
  item: { margin: token('space.0'), padding: token('space.0') },
});

export interface ChartLegendItem {
  readonly label: string;
  /** A brand hex from `chartColors` (or any valid SVG colour). */
  readonly color: string;
  /** `square` for bars and cells (default), `line` for line charts, `dot` for a marker. */
  readonly shape?: 'square' | 'line' | 'dot';
  /** Only for `line`: a dashed line. */
  readonly dashed?: boolean;
}

export interface ChartLegendProps {
  readonly items: readonly ChartLegendItem[];
}

const Swatch = ({ color, shape = 'square', dashed }: ChartLegendItem): ReactElement =>
  shape === 'dot' ? (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="3.5" fill={brand.white} stroke={color} strokeWidth="2" />
    </svg>
  ) : shape === 'line' ? (
    <svg width="16" height="4" viewBox="0 0 16 4" aria-hidden="true">
      <line
        x1="2"
        y1="2"
        x2="14"
        y2="2"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={dashed ? '3 3' : undefined}
      />
    </svg>
  ) : (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <rect width="12" height="12" rx="2" fill={color} />
    </svg>
  );

/**
 * The one legend of every chart. Swatches are SVG so the colour travels as an attribute, with no
 * inline style. The list and each entry are flex rows (not list items), so every swatch and label
 * share the vertical centre of the row they sit in.
 */
export const ChartLegend = ({ items }: ChartLegendProps): ReactElement => (
  <Inline as="ul" xcss={styles.list} space="space.200" alignBlock="center" shouldWrap>
    {items.map((item) => (
      <Inline as="li" key={item.label} xcss={styles.item} space="space.075" alignBlock="center">
        <Swatch {...item} />
        <Text size="small" color="color.text.subtle">
          {item.label}
        </Text>
      </Inline>
    ))}
  </Inline>
);
