import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { SampleLabel } from '../../../components/SampleLabel';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { TextLink } from '../../../components/TextLink';
import type { FairviewApi } from '../../../ports/FairviewApi';
import type { InsightsApi } from '../../../ports/InsightsApi';
import type { ReviewDeleteApi } from '../../../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../../../ports/ReviewLaunchApi';
import { formatPeriod } from '../utils/format';
import { CompletionBar } from './CompletionBar';
import { ReviewActionsMenu } from './ReviewActionsMenu';

const HEADERS = ['Name', 'Status', 'Period under review', 'People', 'Completed', ''] as const;

export interface ReviewsTableProps {
  readonly reviews: readonly ReviewSummaryView[];
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly insightsApi: InsightsApi;
  readonly onOpenReview: (id: string) => void;
  readonly onChanged: () => void;
}

export const ReviewsTable = ({
  reviews,
  api,
  launchApi,
  deleteApi,
  insightsApi,
  onOpenReview,
  onChanged,
}: ReviewsTableProps): ReactElement => (
  <DataTable label="Performance reviews" headers={HEADERS}>
    {reviews.map((review) => (
      <TableRow
        key={review.id}
        cells={[
          <Inline key="name" space="space.100" alignBlock="center" shouldWrap>
            <TextLink onClick={() => onOpenReview(review.id)}>{review.name}</TextLink>
            {review.isSample && <SampleLabel />}
          </Inline>,
          <StatusLozenge key="status" status={review.status} />,
          <Text key="period">{formatPeriod(review.periodFrom, review.periodTo)}</Text>,
          <Text key="people">{review.peopleCount}</Text>,
          <CompletionBar
            key="completed"
            reviewName={review.name}
            percentage={review.completion.percentage}
          />,
          <ReviewActionsMenu
            key="actions"
            review={review}
            api={api}
            launchApi={launchApi}
            deleteApi={deleteApi}
            insightsApi={insightsApi}
            onChanged={onChanged}
          />,
        ]}
      />
    ))}
  </DataTable>
);
