import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { SampleLabel } from '../../../components/SampleLabel';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { formatPeriod } from '../../reviews/utils/format';
import { CloseReviewButton } from './CloseReviewButton';
import { DeleteReviewButton } from './DeleteReviewButton';
import { LaunchReviewButton } from './LaunchReviewButton';

export interface ReviewHeaderProps {
  readonly review: ReviewDetailView;
  readonly onBack: () => void;
  /** Draft only. Without a handler `Delete` is not shown. */
  readonly onDelete?: () => void;
  readonly onLaunch?: () => void;
  /** Open reviews only. Without a handler `Close review` is not shown. */
  readonly onClose?: () => void;
}

/** The answering window is written without the year (wireframe 04). */
const periodLine = (review: ReviewDetailView): string => {
  const period = formatPeriod(review.periodFrom, review.periodTo);
  const answered = formatPeriod(review.windowOpens, review.windowCloses).replace(/, \d{4}$/, '');
  const suffix = review.status === 'CLOSED' ? ' · read-only' : '';
  return `Period under review ${period} · answered ${answered}${suffix}`;
};

export const ReviewHeader = ({
  review,
  onBack,
  onDelete,
  onLaunch,
  onClose,
}: ReviewHeaderProps): ReactElement => (
  <Stack space="space.100">
    <Breadcrumbs label="Breadcrumb">
      <BreadcrumbsItem text="Reviews" onClick={onBack} />
      <BreadcrumbsItem text={review.name} />
    </Breadcrumbs>
    <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
      <Inline space="space.150" alignBlock="center" shouldWrap>
        <Heading as="h1" size="large">
          {review.name}
        </Heading>
        <StatusLozenge status={review.status} />
        {review.isSample && <SampleLabel />}
      </Inline>
      <Inline space="space.100">
        {review.status === 'DRAFT' && onDelete && <DeleteReviewButton onDelete={onDelete} />}
        {review.status === 'DRAFT' && <LaunchReviewButton onLaunch={onLaunch} />}
        {review.status === 'OPEN' && onClose && <CloseReviewButton onClose={onClose} />}
      </Inline>
    </Inline>
    {review.status !== 'DRAFT' && (
      <Text size="small" color="color.text.subtle">
        {periodLine(review)}
      </Text>
    )}
  </Stack>
);
