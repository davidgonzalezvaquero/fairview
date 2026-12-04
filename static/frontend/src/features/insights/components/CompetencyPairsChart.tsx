import { Box } from '@atlaskit/primitives/compiled/box';
import { cssMap } from '@atlaskit/css';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CompetencyPairView } from '@shared/types';
import type { ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLegend } from '../../../components/ChartLegend';
import { chartColors } from '../../../components/chartTokens';
import { formatValue } from '../utils/format';
import { SectionCard } from './SectionCard';

const styles = cssMap({ chart: { width: '100%', height: '260px' } });

const LEGEND = [
  { label: 'Self', color: chartColors.self },
  { label: 'Peers', color: chartColors.peers },
] as const;

const tick = { fill: token('color.text.subtle'), fontSize: 12 };

/** Text alternative of the chart: every value the bars draw, in question order. */
const describe = (pairs: readonly CompetencyPairView[]): string =>
  pairs
    .map(
      (pair) =>
        `${pair.title}: self ${formatValue(pair.selfAverage)}, peers ${formatValue(pair.peersAverage)}`,
    )
    .join('. ');

export interface CompetencyPairsChartProps {
  readonly competencies: readonly CompetencyPairView[];
}

export const CompetencyPairsChart = ({ competencies }: CompetencyPairsChartProps): ReactElement => (
  <SectionCard
    title="Self vs peers by competency"
    collapseKey="review.competencies"
    aside={<ChartLegend items={LEGEND} />}
  >
    <Stack space="space.100">
      <Box
        xcss={styles.chart}
        role="img"
        aria-label={`Average rating by competency, self and peers. ${describe(competencies)}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...competencies]} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke={chartColors.grid} />
            <XAxis dataKey="title" tick={tick} interval={0} />
            <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={tick} width={24} />
            <Tooltip formatter={(value) => formatValue(typeof value === 'number' ? value : null)} />
            <Bar dataKey="selfAverage" name="Self" fill={chartColors.self} />
            <Bar dataKey="peersAverage" name="Peers" fill={chartColors.peers} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
      <Text size="small" color="color.text.subtle">
        Peer bars appear when at least 3 selected users have visible peer data.
      </Text>
    </Stack>
  </SectionCard>
);
