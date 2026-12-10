import { token } from '@atlaskit/tokens';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { CrossPeriodReviewView, CrossPeriodSentenceKey } from '@shared/types';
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
import type { TooltipContentProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { brand, chartColors } from '../../../components/chartTokens';
import { CollapsibleCard } from '../../../components/CollapsibleCard';
import { DataTable, TableRow } from '../../../components/DataTable';
import { SummarySentence } from '../../../components/SummarySentence';
import type { Summaries } from '../../insights/hooks/useSummaries';
import { formatPercent } from '../../insights/utils/format';
import { formatPeriod } from '../../reviews/utils/format';
import type { EvidencePoint } from '../utils/format';
import { evidenceChartData } from '../utils/format';
import { AccessibleChart } from './AccessibleChart';
import { ChartTooltipContent } from './ChartTooltipContent';

export interface EvidenceTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Same order and length as `reviews`. */
  readonly values: readonly (number | null)[];
  readonly summaries: Summaries<CrossPeriodSentenceKey>;
}

const percentLabel = (value: unknown): string =>
  typeof value === 'number' ? formatPercent(value) : '';

const BarTooltip = ({
  active,
  payload,
}: TooltipContentProps<ValueType, NameType>): ReactElement | null => {
  const point = payload?.[0]?.payload as EvidencePoint | undefined;
  if (!active || !point || point.percent === null) return null;
  return (
    <ChartTooltipContent
      title={point.name}
      lines={[`${point.percent}% of peer ratings with evidence`]}
    />
  );
};

export const EvidenceTrend = ({ reviews, values, summaries }: EvidenceTrendProps): ReactElement => (
  <CollapsibleCard title="Ratings with evidence by review" storageKey="crossPeriod.evidence">
    <Stack space="space.100">
      <Text size="small" color="color.text.subtle">
        Share of peer ratings that link to at least one piece of work, per closed review.
      </Text>
      <SummarySentence pending={summaries.pending} sentence={summaries.sentences.evidence} />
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
            data={[...evidenceChartData(reviews, values)]}
            margin={{ top: 16, right: 8, bottom: 0, left: 8 }}
          >
            <XAxis
              dataKey="review"
              tickLine={false}
              stroke={chartColors.grid}
              tick={{ fill: token('color.text.subtle') }}
            />
            <YAxis domain={[0, 100]} hide />
            <Tooltip shared={false} cursor={false} content={BarTooltip} />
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
    </Stack>
  </CollapsibleCard>
);
