import type { ReactElement } from 'react';
import { brand } from '../../../components/chartTokens';

const BAR_WIDTH = 14;
const GAP = 4;
const HEIGHT = 28;

export interface MiniBarsProps {
  /** One value per review, oldest first; null leaves a gap. */
  readonly values: readonly (number | null)[];
}

/** Decorative bars: previous reviews light teal, the latest one dark teal. */
export const MiniBars = ({ values }: MiniBarsProps): ReactElement => {
  const peak = Math.max(0, ...values.map((value) => Math.abs(value ?? 0)));
  const width = values.length * (BAR_WIDTH + GAP) - GAP;
  return (
    <svg width={Math.max(width, 0)} height={HEIGHT} aria-hidden="true">
      {values.map((value, index) => {
        if (value === null || peak === 0) return null;
        const height = Math.max(3, (Math.abs(value) / peak) * HEIGHT);
        return (
          <rect
            // Position is the identity: the list is fixed per render.
            key={index}
            x={index * (BAR_WIDTH + GAP)}
            y={HEIGHT - height}
            width={BAR_WIDTH}
            height={height}
            rx={2}
            fill={index === values.length - 1 ? brand.fairTeal : brand.teal300}
          />
        );
      })}
    </svg>
  );
};
