import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { CrossPeriodReviewView, TeamTrendRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { CollapsibleCard } from '../../../components/CollapsibleCard';
import { DataTable, TableRow } from '../../../components/DataTable';
import { HeatLegend } from '../../../components/HeatLegend';
import { RelativeHeatCell } from '../../../components/RelativeHeatCell';
import { ScrollArea } from '../../../components/ScrollArea';
import { formatValue } from '../../../utils/metricFormat';
import { shortLabels, tooltipTitle } from '../utils/format';

export interface TeamTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Already sorted by team name by the backend. */
  readonly rows: readonly TeamTrendRowView[];
  /** Company average of each review (the reference of the cells), same order as `reviews`. */
  readonly companyAverages?: readonly (number | null)[];
}

export const TeamTrend = ({ reviews, rows, companyAverages }: TeamTrendProps): ReactElement => {
  // Every column after Team is a heat cell.
  const heatColumns = new Set(reviews.map((_, index) => index + 1));
  return (
    <CollapsibleCard title="Teams vs. Company Average" storageKey="crossPeriod.teams">
      <Stack space="space.100">
        <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
          <Text color="color.text.subtle">
            Each cell compares the team’s average peer rating with the company average of the same
            review.
          </Text>
          <HeatLegend />
        </Inline>
        <ScrollArea>
          <DataTable
            label="Teams vs. Company Average"
            headers={[
              'Team',
              ...shortLabels(reviews).map((period, index) => (
                <Stack key={period} space="space.0">
                  <span>{period}</span>
                  {companyAverages && (
                    <Text size="small" color="color.text.subtlest">
                      Company {formatValue(companyAverages[index] ?? null)}
                    </Text>
                  )}
                </Stack>
              )),
            ]}
          >
            {rows.map((row) => (
              <TableRow
                key={row.teamId}
                flushCells={heatColumns}
                cells={[
                  <Text key="team" weight="bold">
                    {row.teamName}
                  </Text>,
                  ...reviews.map((review, index) => (
                    <RelativeHeatCell
                      key={review.reviewId}
                      cell={row.cells[index] ?? null}
                      label={`${row.teamName} · ${tooltipTitle(review)}`}
                      reference="company average"
                    />
                  )),
                ]}
              />
            ))}
          </DataTable>
        </ScrollArea>
      </Stack>
    </CollapsibleCard>
  );
};
