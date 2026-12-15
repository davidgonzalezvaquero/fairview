import Heading from '@atlaskit/heading/heading';
import { Text } from '@atlaskit/primitives/compiled/text';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { DataTable, TableRow } from '../../../components/DataTable';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { TextLink } from '../../../components/TextLink';
import type { InsightsApi } from '../../../ports/InsightsApi';
import { formatPeriod } from '../../../utils/reviewFormat';
import { useTeamReviews } from '../hooks/useTeamReviews';

export interface TeamReviewsBlockProps {
  readonly api: InsightsApi;
  readonly onOpenReview: (reviewId: string) => void;
}

/** Reviews in which someone reports to the user. Nothing is shown when there are none. */
export const TeamReviewsBlock = ({
  api,
  onOpenReview,
}: TeamReviewsBlockProps): ReactElement | null => {
  const { reviews, error } = useTeamReviews(api);

  if (error) return <SectionMessage appearance="error">{error}</SectionMessage>;
  if (reviews.length === 0) return null;

  return (
    <Stack space="space.100">
      <Heading as="h2" size="small">
        Reviews with your team
      </Heading>
      <Card>
        <DataTable label="Reviews with your team" headers={['Review', 'Period', 'Status']}>
          {reviews.map((review) => (
            <TableRow
              key={review.id}
              cells={[
                <TextLink key="name" onClick={() => onOpenReview(review.id)}>
                  {review.name}
                </TextLink>,
                <Text key="period">{formatPeriod(review.periodFrom, review.periodTo)}</Text>,
                <StatusLozenge key="status" status={review.status} />,
              ]}
            />
          ))}
        </DataTable>
      </Card>
    </Stack>
  );
};
