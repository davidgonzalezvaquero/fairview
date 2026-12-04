import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CompetencyTrendRowView, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartLegend } from '../../../components/ChartLegend';
import { chartColors } from '../../../components/chartTokens';
import { CollapsibleCard } from '../../../components/CollapsibleCard';
import { DataTable, TableRow } from '../../../components/DataTable';
import { formatValue } from '../../insights/utils/format';
import { competencyChartData, reviewHeaders } from '../utils/format';
import { AccessibleChart } from './AccessibleChart';

// Categorical series: never red or green, and never the Self/Rovo hues (orange, purple).
const SERIES_COLORS: readonly string[] = [
  chartColors.peers,
  token('color.chart.blue.bold'),
  token('color.chart.magenta.bold'),
  token('color.chart.yellow.bold'),
  token('color.chart.gray.bold'),
  token('color.chart.teal.bolder'),
  token('color.chart.blue.bolder'),
  token('color.chart.magenta.bolder'),
];
const DASHES: readonly (string | undefined)[] = [undefined, '6 3', '2 3'];

const colorAt = (index: number): string =>
  SERIES_COLORS[index % SERIES_COLORS.length] ?? chartColors.peers;
const dashAt = (index: number): string | undefined =>
  DASHES[Math.floor(index / SERIES_COLORS.length) % DASHES.length];

export interface CompetencyTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  readonly rows: readonly CompetencyTrendRowView[];
}

export const CompetencyTrend = ({ reviews, rows }: CompetencyTrendProps): ReactElement => {
  const headers = reviewHeaders(reviews);
  const data = competencyChartData(headers, rows);
  return (
    <CollapsibleCard title="Peer rating by competency" storageKey="crossPeriod.competencies">
      <AccessibleChart
        label="Line chart of the average peer rating of each competency across reviews. The table below has the same values."
        legend={
          <ChartLegend
            items={rows.map((row, index) => ({ label: row.competency, color: colorAt(index) }))}
          />
        }
        table={
          <DataTable label="Peer rating by competency" headers={['Competency', ...headers]}>
            {rows.map((row) => (
              <TableRow
                key={row.competency}
                cells={[
                  <Text key="competency" weight="bold">
                    {row.competency}
                  </Text>,
                  ...reviews.map((review, index) => (
                    <Text key={review.reviewId}>{formatValue(row.values[index] ?? null)}</Text>
                  )),
                ]}
              />
            ))}
          </DataTable>
        }
      >
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis
              dataKey="review"
              tickLine={false}
              interval={0}
              padding={{ left: 72, right: 72 }}
            />
            <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={28} tickLine={false} />
            <Tooltip />
            {rows.map((row, index) => (
              <Line
                key={row.competency}
                type="monotone"
                dataKey={`c${index}`}
                name={row.competency}
                stroke={colorAt(index)}
                strokeDasharray={dashAt(index)}
                strokeWidth={2}
                dot
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </AccessibleChart>
    </CollapsibleCard>
  );
};
