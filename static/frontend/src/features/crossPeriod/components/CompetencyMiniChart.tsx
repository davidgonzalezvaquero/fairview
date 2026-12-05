import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CompetencyTrendRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { chartColors } from '../../../components/chartTokens';
import { formatValue } from '../../insights/utils/format';
import { competencyPoints, lastValue } from '../utils/format';

const styles = cssMap({
  value: { color: token('color.text.accent.teal'), fontWeight: token('font.weight.bold') },
  card: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.medium'),
    padding: token('space.150'),
    minWidth: '0px',
  },
});

export interface CompetencyMiniChartProps {
  readonly row: CompetencyTrendRowView;
  /** Review column titles, same order as the values. */
  readonly headers: readonly string[];
}

/** One competency: Self dashed amber, Peers solid teal with dots. Decorative; the table has the values. */
export const CompetencyMiniChart = ({ row, headers }: CompetencyMiniChartProps): ReactElement => (
  <Box xcss={styles.card}>
    <Stack space="space.100">
      <Inline space="space.100" spread="space-between" alignBlock="center">
        <Text weight="bold">{row.competency}</Text>
        <Box as="span" xcss={styles.value}>
          {formatValue(lastValue(row.values))}
        </Box>
      </Inline>
      <ResponsiveContainer width="100%" height={90}>
        <LineChart
          accessibilityLayer={false}
          data={[...competencyPoints(headers, row)]}
          margin={{ top: 8, right: 12, bottom: 0, left: 12 }}
        >
          <CartesianGrid stroke={chartColors.grid} vertical={false} />
          <XAxis dataKey="review" hide />
          <YAxis domain={[1, 5]} hide />
          <Line
            type="monotone"
            dataKey="self"
            name="Self"
            stroke={chartColors.self}
            strokeDasharray="5 4"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="peers"
            name="Peers avg"
            stroke={chartColors.peers}
            strokeWidth={2}
            dot={{ r: 3, fill: chartColors.peers, stroke: chartColors.peers }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </Stack>
  </Box>
);
