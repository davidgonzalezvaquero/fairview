import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { AppEmptyState } from '../components/AppEmptyState';
import { PageHeader } from '../components/PageHeader';
import { PageLoading } from '../components/PageLoading';
import { ReviewCard } from '../features/myReviews/components/ReviewCard';
import { useMyAssignments } from '../features/myReviews/hooks/useMyAssignments';
import type { AssessmentApi } from '../ports/AssessmentApi';

export interface PendingReviewsPageProps {
  readonly api: AssessmentApi;
  readonly onOpenAssessment: (assignmentId: string) => void;
}

/** The evaluations the person still has to do: self and peers, in Open reviews only. */
export const PendingReviewsPage = (props: PendingReviewsPageProps): ReactElement => {
  const { reviews, closedNotices, error, isLoading } = useMyAssignments(props.api);

  return (
    <Stack space="space.300">
      <PageHeader title="Pending reviews" />
      {closedNotices.map((notice) => (
        <SectionMessage key={notice.reviewId} appearance="information">
          “{notice.reviewName}” has closed. Pending reviews can no longer be submitted.
        </SectionMessage>
      ))}
      {isLoading && <PageLoading label="Loading your reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && reviews.length === 0 && (
        <AppEmptyState
          illustration="pendingReviews"
          title="You're all caught up"
          description="When a review opens, the self-review and peer reviews you need to complete will appear here."
        />
      )}
      {reviews.map((review) => (
        <ReviewCard
          key={review.reviewId}
          review={review}
          onOpenAssessment={props.onOpenAssessment}
        />
      ))}
    </Stack>
  );
};
