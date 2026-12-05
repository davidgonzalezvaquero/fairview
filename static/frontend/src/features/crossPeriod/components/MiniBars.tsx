import { Inline } from '@atlaskit/primitives/compiled/inline';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { brand } from '../../../components/chartTokens';

const BAR_WIDTH = 14;
const HEIGHT = 28;

export interface MiniBarsProps {
  /** One value per review, oldest first; null leaves a gap. */
  readonly values: readonly (number | null)[];
  /** Review names, same order as `values`. */
  readonly labels: readonly string[];
  readonly format: (value: number | null) => string;
}

/**
 * Bars: previous reviews light teal, the latest one dark teal. The tooltip is mouse-only on
 * purpose: the bars are not focusable and stay hidden from assistive technology, because the
 * latest value is the card's number and the chart is a visual complement.
 */
export const MiniBars = ({ values, labels, format }: MiniBarsProps): ReactElement => {
  const peak = Math.max(0, ...values.map((value) => Math.abs(value ?? 0)));
  return (
    <Inline space="space.050" alignBlock="end">
      {values.map((value, index) => {
        const height =
          value === null || peak === 0 ? 0 : Math.max(3, (Math.abs(value) / peak) * HEIGHT);
        return (
          <Tooltip
            // Position is the identity: the list is fixed per render.
            key={index}
            content={`${labels[index] ?? ''}: ${format(value)}`}
          >
            <svg width={BAR_WIDTH} height={HEIGHT} aria-hidden="true">
              <rect
                y={HEIGHT - height}
                width={BAR_WIDTH}
                height={height}
                rx={2}
                fill={index === values.length - 1 ? brand.fairTeal : brand.teal300}
              />
            </svg>
          </Tooltip>
        );
      })}
    </Inline>
  );
};
