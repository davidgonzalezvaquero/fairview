import { token } from '@atlaskit/tokens';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { brand, chartColors } from '../../../components/chartTokens';
import { CollapsibleCard } from '../../../components/CollapsibleCard';
import { DataTable, TableRow } from '../../../components/DataTable';
import { formatPercent } from '../../insights/utils/format';
import { formatPeriod } from '../../reviews/utils/format';
import { evidenceChartData, reviewHeaders } from '../utils/format';
import { AccessibleChart } from './AccessibleChart';

export interface EvidenceTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Same order and length as `reviews`. */
  readonly values: readonly (number | null)[];
}

const percentLabel = (value: unknown): string =>
  typeof value === 'number' ? formatPercent(value) : '';

export const EvidenceTrend = ({ reviews, values }: EvidenceTrendProps): ReactElement => (
  <CollapsibleCard title="Ratings with evidence by review" storageKey="crossPeriod.evidence">
    <AccessibleChart
      label="Bar chart of the percentage of ratings with evidence in each review. The table below has the same values."
      table={
        <DataTable
          label="Ratings with evidence by review"
          headers={['Review', 'Period', 'Ratings with evidence']}
        >
          {reviews.map((review, index) => (
            <TableRow
              key={review.reviewId}
              cells={[
                <Text key="review" weight="bold">
                  {review.reviewName}
                </Text>,
                <Text key="period">{formatPeriod(review.periodFrom, review.periodTo)}</Text>,
                <Text key="evidence">{formatPercent(values[index] ?? null)}</Text>,
              ]}
            />
          ))}
        </DataTable>
      }
    >
      <ResponsiveContainer width="100%" height={160}>
        <BarChart
          accessibilityLayer={false}
          data={[...evidenceChartData(reviewHeaders(reviews), values)]}
          margin={{ top: 16, right: 8, bottom: 0, left: 8 }}
        >
          <XAxis
            dataKey="review"
            tickLine={false}
            stroke={chartColors.grid}
            tick={{ fill: token('color.text.subtle') }}
          />
          <YAxis domain={[0, 100]} hide />
          <Tooltip formatter={percentLabel} />
          <Bar
            dataKey="percent"
            name="Ratings with evidence"
            fill={brand.teal300}
            maxBarSize={56}
            isAnimationActive={false}
          >
            {reviews.map((review, index) => (
              <Cell
                key={review.reviewId}
                fill={index === reviews.length - 1 ? brand.fairTeal : brand.teal300}
              />
            ))}
            <LabelList
              dataKey="percent"
              position="top"
              formatter={percentLabel}
              fill={chartColors.ink}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </AccessibleChart>
  </CollapsibleCard>
);
