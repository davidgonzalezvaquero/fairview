import { cssMap } from '@atlaskit/css';
import type { RowType } from '@atlaskit/dynamic-table/types';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewSummaryView } from '@shared/types';
import type { ReactNode } from 'react';
import { SampleLabel } from '../../../components/SampleLabel';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { TextLink } from '../../../components/TextLink';
import type { AppHref } from '../../../hooks/useAppHref';
import { toReviewPath } from '../../../types/reviewRoute';
import { formatPeriod } from '../../../utils/reviewFormat';
import type { SortOrder } from '../utils/reviewList';
import { CompletionBar } from './CompletionBar';

const styles = cssMap({
  noWrap: { whiteSpace: 'nowrap' },
});

export interface ReviewRowArgs {
  readonly review: ReviewSummaryView;
  /** Place of the row in the order chosen by the list. */
  readonly position: number;
  readonly sortOrder: SortOrder;
  readonly actions: ReactNode;
  readonly onOpenReview: (id: string) => void;
  readonly appHref?: AppHref;
}

export const reviewRow = (props: ReviewRowArgs): RowType => {
  const { review, appHref } = props;
  // `DynamicTable` sorts by cell key. The rows are already ordered, so every cell carries the
  // position, signed so that either direction keeps that order.
  const sortValue = props.sortOrder === 'ASC' ? props.position : -props.position;
  const contents = [
    <Inline key="name" space="space.100" alignBlock="center">
      <TextLink
        href={appHref?.(toReviewPath(review.id))}
        onClick={() => props.onOpenReview(review.id)}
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
    props.actions,
  ];
  return {
    key: review.id,
    cells: contents.map((content) => ({ key: sortValue, content })),
  };
};
