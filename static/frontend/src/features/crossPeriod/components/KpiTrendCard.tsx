import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { KpiTile } from '../../../components/KpiTile';
import { MiniBars } from './MiniBars';

export interface KpiTrendCardProps {
  readonly label: string;
  readonly value: string;
  /** Change against the previous review, already formatted. */
  readonly delta: string | null;
  readonly history: readonly (number | null)[];
  /** Company figure of each review, drawn next to `history`. */
  readonly compare?: readonly (number | null)[];
  /** Period and review names for the bar tooltips, same order as `history`. */
  readonly reviewLabels: readonly string[];
  readonly format: (value: number | null) => string;
  /** `Last 3 reviews · Q2 '26 → Q4 '26`, only with two or more reviews. */
  readonly range: string | null;
  readonly description?: string;
}

/** `KpiTile` with the history bars of the last reviews. */
export const KpiTrendCard = ({
  label,
  value,
  delta,
  history,
  compare,
  reviewLabels,
  format,
  range,
  description,
}: KpiTrendCardProps): ReactElement => (
  <KpiTile label={label} value={value} delta={delta} detail={description}>
    <MiniBars values={history} compare={compare} labels={reviewLabels} format={format} />
    {range && (
      <Text size="small" color="color.text.subtle">
        {range}
      </Text>
    )}
  </KpiTile>
);
