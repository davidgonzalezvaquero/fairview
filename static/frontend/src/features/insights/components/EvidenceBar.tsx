import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { brand, chartColors } from '../../../components/chartTokens';
import { formatPercent } from '../../../utils/metricFormat';

export interface EvidenceBarProps {
  /** Reviewed person, for the tooltip text. */
  readonly name?: string;
  /** 0 to 100, calculated by the backend. Null paints an empty track and a dash. */
  readonly percentage: number | null;
}

/** Small teal bar on a neutral track plus the percentage. The drawing is decorative. */
export const EvidenceBar = ({ percentage, name }: EvidenceBarProps): ReactElement => {
  const bar = (
    <svg width="72" height="6" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="6" rx="3" fill={chartColors.track} />
      <rect width={percentage ?? 0} height="6" rx="3" fill={brand.fairTeal} />
    </svg>
  );
  return (
    <Inline space="space.100" alignBlock="center">
      {/* Null means hidden or no data, not 0 %: no tooltip then. */}
      {percentage === null ? (
        bar
      ) : (
        <Tooltip content={`${percentage}% of ${name ? `${name}'s ` : ''}ratings with evidence`}>
          {bar}
        </Tooltip>
      )}
      <Text>{formatPercent(percentage)}</Text>
    </Inline>
  );
};
