import { Text } from '@atlaskit/primitives/compiled/text';
import type { CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ScrollArea } from '../../../components/ScrollArea';
import { SectionCard } from '../../insights/components/SectionCard';
import { formatPercent } from '../../insights/utils/format';
import { formatPeriod } from '../../reviews/utils/format';

export interface EvidenceTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Same order and length as `reviews`. */
  readonly values: readonly (number | null)[];
}

export const EvidenceTrend = ({ reviews, values }: EvidenceTrendProps): ReactElement => (
  <SectionCard title="Ratings with evidence by review">
    <ScrollArea>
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
    </ScrollArea>
  </SectionCard>
);
