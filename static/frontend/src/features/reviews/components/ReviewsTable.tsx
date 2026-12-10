import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { SampleLabel } from '../../../components/SampleLabel';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { TextLink } from '../../../components/TextLink';
import type { AppHref } from '../../../hooks/useAppHref';
import type { FairviewApi } from '../../../ports/FairviewApi';
import type { InsightsApi } from '../../../ports/InsightsApi';
import type { ReviewDeleteApi } from '../../../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../../../ports/ReviewLaunchApi';
import { toReviewPath } from '../../../types/reviewRoute';
import { formatPeriod } from '../utils/format';
import { CompletionBar } from './CompletionBar';
import { ReviewActionsMenu } from './ReviewActionsMenu';

const HEADERS = ['Name', 'Status', 'Period under review', 'People', 'Completed', 'Actions'] as const;
const HIDDEN_HEADERS: ReadonlySet<number> = new Set([HEADERS.length - 1]);

const styles = cssMap({
  noWrap: { whiteSpace: 'nowrap' },
});

export interface ReviewsTableProps {
  readonly reviews: readonly ReviewSummaryView[];
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly insightsApi: InsightsApi;
  readonly onOpenReview: (id: string) => void;
  /** Full links for the names; until the host answers they stay buttons. */
  readonly appHref?: AppHref;
  readonly onChanged: () => void;
}

export const ReviewsTable = ({
  reviews,
  api,
  launchApi,
  deleteApi,
  insightsApi,
  onOpenReview,
  appHref,
  onChanged,
}: ReviewsTableProps): ReactElement => (
  <DataTable label="Performance reviews" headers={HEADERS} hiddenHeaders={HIDDEN_HEADERS}>
    {reviews.map((review) => (
      <TableRow
        key={review.id}
        cells={[
          <Inline key="name" space="space.100" alignBlock="center">
            <TextLink
              href={appHref?.(toReviewPath(review.id))}
              onClick={() => onOpenReview(review.id)}
            >
              {review.name}
            </TextLink>
            {review.isSample && <SampleLabel />}
          </Inline>,
          <StatusLozenge key="status" status={review.status} />,
          <Box key="period" xcss={styles.noWrap}>
            <Text>{formatPeriod(review.periodFrom, review.periodTo)}</Text>
          </Box>,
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
