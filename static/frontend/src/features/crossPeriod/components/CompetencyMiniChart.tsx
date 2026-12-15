import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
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
import type { TooltipContentProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { chartColors } from '../../../components/chartTokens';
import { formatValue } from '../../../utils/metricFormat';
import { changeText, competencyPoints, lastValue } from '../utils/format';
import type { CompetencyPoint } from '../utils/format';
import { ChartTooltipContent } from './ChartTooltipContent';

/** More period labels than this no longer fit side by side (`Q2 '26`) and are tilted. */
const MAX_FLAT_LABELS = 3;
const CHART_HEIGHT = 200;

const PointTooltip = ({
  active,
  payload,
}: TooltipContentProps<ValueType, NameType>): ReactElement | null => {
  const point = payload?.[0]?.payload as CompetencyPoint | undefined;
  if (!active || !point) return null;
  return (
    <ChartTooltipContent
      title={point.title}
      lines={[`Self ${formatValue(point.self)}`, `Peers avg ${formatValue(point.peers)}`]}
    />
  );
};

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
  /** Reviews shown, same order as the values. */
  readonly reviews: readonly CrossPeriodReviewView[];
}

/**
 * One competency: Self dashed amber, Peers solid teal with dots. Decorative; the table has the values.
 * Lines skip a review whose group is hidden (under 3 people): without `connectNulls` the Self line,
 * which has no dots, would vanish.
 */
export const CompetencyMiniChart = ({ row, reviews }: CompetencyMiniChartProps): ReactElement => {
  const tilted = reviews.length > MAX_FLAT_LABELS;
  return (
    <Box xcss={styles.card}>
      <Stack space="space.100">
        <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
          <Text weight="bold">{row.competency}</Text>
          <Inline space="space.075" alignBlock="center">
            <Box as="span" xcss={styles.value}>
              {formatValue(lastValue(row.values))}
            </Box>
            {changeText(row.change) && (
              <Text size="small" color="color.text.subtle">
                {changeText(row.change)}
              </Text>
            )}
          </Inline>
        </Inline>
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          <LineChart
            accessibilityLayer={false}
            data={[...competencyPoints(reviews, row)]}
            margin={{ top: 8, right: 8, bottom: 0, left: tilted ? 16 : 8 }}
          >
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis
              dataKey="review"
              tickLine={false}
              axisLine={false}
              padding={{ left: 12, right: 12 }}
              interval={tilted ? 0 : 'preserveStartEnd'}
              angle={tilted ? -45 : 0}
              textAnchor={tilted ? 'end' : 'middle'}
              height={tilted ? 48 : 24}
              tick={{ fill: token('color.text.subtle'), fontSize: 12 }}
            />
            <YAxis domain={[1, 5]} hide />
            <Tooltip content={PointTooltip} cursor={{ stroke: chartColors.grid }} />
            <Line
              type="monotone"
              dataKey="self"
              name="Self"
              stroke={chartColors.self}
              strokeDasharray="5 4"
              strokeWidth={2}
              dot={false}
              connectNulls
              activeDot={{ r: 4, fill: chartColors.self, stroke: chartColors.self }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="peers"
              name="Peers avg"
              stroke={chartColors.peers}
              strokeWidth={2}
              connectNulls
              dot={{ r: 3, fill: chartColors.peers, stroke: chartColors.peers }}
              activeDot={{ r: 5, fill: chartColors.peers, stroke: chartColors.peers }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Stack>
    </Box>
  );
};
