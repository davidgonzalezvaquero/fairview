import { Text } from '@atlaskit/primitives/compiled/text';
import type { CompetencyTrendRowView, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ScrollArea } from '../../../components/ScrollArea';
import { SectionCard } from '../../insights/components/SectionCard';
import { formatValue } from '../../insights/utils/format';
import { reviewHeaders } from '../utils/format';

export interface CompetencyTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  readonly rows: readonly CompetencyTrendRowView[];
}

export const CompetencyTrend = ({ reviews, rows }: CompetencyTrendProps): ReactElement => (
  <SectionCard title="Peer rating by competency">
    <ScrollArea>
      <DataTable
        label="Peer rating by competency"
        headers={['Competency', ...reviewHeaders(reviews)]}
      >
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
    </ScrollArea>
  </SectionCard>
);
