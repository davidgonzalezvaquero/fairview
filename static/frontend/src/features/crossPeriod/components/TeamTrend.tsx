import { Text } from '@atlaskit/primitives/compiled/text';
import type { CrossPeriodReviewView, TeamTrendRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ScrollArea } from '../../../components/ScrollArea';
import { HeatCell } from '../../insights/components/HeatCell';
import { SectionCard } from '../../insights/components/SectionCard';
import { reviewHeaders } from '../utils/format';

export interface TeamTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Already sorted by team name by the backend. */
  readonly rows: readonly TeamTrendRowView[];
}

export const TeamTrend = ({ reviews, rows }: TeamTrendProps): ReactElement => (
  <SectionCard title="Teams over time">
    <ScrollArea>
      <DataTable label="Teams over time" headers={['Team', ...reviewHeaders(reviews)]}>
        {rows.map((row) => (
          <TableRow
            key={row.teamId}
            cells={[
              <Text key="team" weight="bold">
                {row.teamName}
              </Text>,
              ...reviews.map((review, index) => (
                <HeatCell key={review.reviewId} cell={row.cells[index] ?? null} />
              )),
            ]}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </SectionCard>
);
