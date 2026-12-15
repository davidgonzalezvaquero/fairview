import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import DynamicTable from '@atlaskit/dynamic-table';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReviewSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { AppEmptyState } from '../../../components/AppEmptyState';
import { Card } from '../../../components/Card';
import { ScrollArea } from '../../../components/ScrollArea';
import type { AppHref } from '../../../hooks/useAppHref';
import type { FairviewApi } from '../../../ports/FairviewApi';
import type { InsightsApi } from '../../../ports/InsightsApi';
import type { ReviewDeleteApi } from '../../../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../../../ports/ReviewLaunchApi';
import type { ReviewListState } from '../hooks/useReviewList';
import { arrangeReviews, isReviewSortKey, type ReviewSortKey } from '../utils/reviewList';
import { ReviewActionsMenu } from './ReviewActionsMenu';
import { ReviewFilters } from './ReviewFilters';
import { reviewRow } from './reviewRow';

const styles = cssMap({
  // Read by screen readers, not shown: the column of icon menus needs no visible header.
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});

const column = (
  key: ReviewSortKey,
  content: string,
): { key: ReviewSortKey; content: string; isSortable: boolean } => ({
  key,
  content,
  isSortable: true,
});

/** The column keys are the sort keys; the last column holds the row actions. */
const HEAD = {
  cells: [
    column('name', 'Name'),
    column('status', 'Status'),
    column('period', 'Period under review'),
    column('people', 'People'),
    column('completed', 'Completed'),
    {
      key: 'actions',
      content: (
        <Box as="span" xcss={styles.hidden}>
          Actions
        </Box>
      ),
    },
  ],
};

export interface ReviewsTableProps {
  readonly reviews: readonly ReviewSummaryView[];
  /** Filters and order, held by the page so they survive a reload of the list. */
  readonly list: ReviewListState;
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly insightsApi: InsightsApi;
  readonly onOpenReview: (id: string) => void;
  /** Full links for the names; until the host answers they stay buttons. */
  readonly appHref?: AppHref;
  readonly onChanged: () => void;
}

export const ReviewsTable = (props: ReviewsTableProps): ReactElement => {
  const { list, reviews } = props;
  const visible = arrangeReviews(reviews, list);
  const rows = visible.map((review, position) =>
    reviewRow({
      review,
      position,
      sortOrder: list.sort.order,
      onOpenReview: props.onOpenReview,
      appHref: props.appHref,
      actions: (
        <ReviewActionsMenu
          key="actions"
          review={review}
          api={props.api}
          launchApi={props.launchApi}
          deleteApi={props.deleteApi}
          insightsApi={props.insightsApi}
          onChanged={props.onChanged}
        />
      ),
    }),
  );

  return (
    <Stack space="space.150">
      <ReviewFilters list={list} />
      <Card>
        {list.isFiltered && visible.length === 0 ? (
          <AppEmptyState
            variant="search"
            hasIllustration={false}
            title="No reviews match your filters"
            description="Try another name or status."
            primaryAction={<Button onClick={list.clearFilters}>Clear filters</Button>}
          />
        ) : (
          <ScrollArea>
            <DynamicTable
              label="Performance reviews"
              head={HEAD}
              rows={rows}
              // The first render only reads the `default*` pair; later ones follow `sortKey`/`sortOrder`.
              defaultSortKey={list.sort.key}
              defaultSortOrder={list.sort.order}
              sortKey={list.sort.key}
              sortOrder={list.sort.order}
              onSort={({ key, sortOrder }) => {
                if (isReviewSortKey(key)) list.setSort({ key, order: sortOrder });
              }}
            />
          </ScrollArea>
        )}
      </Card>
    </Stack>
  );
};
