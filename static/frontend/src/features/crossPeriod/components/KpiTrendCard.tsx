import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { KpiTile } from '../../../components/KpiTile';
import { MiniBars } from './MiniBars';

const styles = cssMap({
  range: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
});

export interface KpiTrendCardProps {
  readonly label: string;
  readonly value: string;
  /** Change against the previous review, already formatted. */
  readonly delta: string | null;
  readonly history: readonly (number | null)[];
  /** Review names for the bar tooltips, same order as `history`. */
  readonly reviewLabels: readonly string[];
  readonly format: (value: number | null) => string;
  /** `Q2 → Q4`, only when the review names are available. */
  readonly range: string | null;
  readonly description?: string;
}

/** `KpiTile` with the history bars of the last reviews. */
export const KpiTrendCard = ({
  label,
  value,
  delta,
  history,
  reviewLabels,
  format,
  range,
  description,
}: KpiTrendCardProps): ReactElement => (
  <KpiTile label={label} value={value} delta={delta} detail={description}>
    <MiniBars values={history} labels={reviewLabels} format={format} />
    {range && (
      <Box xcss={styles.range}>
        <Text size="small" color="color.text.subtle">
          {range}
        </Text>
      </Box>
    )}
  </KpiTile>
);
