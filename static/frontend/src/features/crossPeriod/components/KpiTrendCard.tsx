import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement, ReactNode } from 'react';
import { Card } from '../../../components/Card';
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
  /** Sentence by Rovo about these numbers. */
  readonly summary?: ReactNode;
}

export const KpiTrendCard = ({
  label,
  value,
  delta,
  history,
  reviewLabels,
  format,
  range,
  description,
  summary,
}: KpiTrendCardProps): ReactElement => (
  <Card>
    <Stack space="space.100">
      <Text size="small" color="color.text.subtle">
        {label}
      </Text>
      <Inline space="space.100" alignBlock="end" shouldWrap>
        <Text weight="bold" size="large">
          {value}
        </Text>
        {delta && (
          <Text size="small" color="color.text.subtle">
            {delta}
          </Text>
        )}
      </Inline>
      <MiniBars values={history} labels={reviewLabels} format={format} />
      {range && (
        <Box xcss={styles.range}>
          <Text size="small" color="color.text.subtle">
            {range}
          </Text>
        </Box>
      )}
      {summary}
      {description && (
        <Text size="small" color="color.text.subtle">
          {description}
        </Text>
      )}
    </Stack>
  </Card>
);
