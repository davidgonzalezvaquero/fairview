import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { ReviewCard } from '../features/myReviews/components/ReviewCard';
import { useMyAssignments } from '../features/myReviews/hooks/useMyAssignments';
import type { AssessmentApi } from '../ports/AssessmentApi';
import { PageLoading } from '../components/PageLoading';

export interface PendingReviewsPageProps {
  readonly api: AssessmentApi;
  readonly onOpenAssessment: (assignmentId: string) => void;
}

/** The evaluations the person still has to do: self and peers, in Open reviews only. */
export const PendingReviewsPage = (props: PendingReviewsPageProps): ReactElement => {
  const { reviews, closedNotices, error, isLoading } = useMyAssignments(props.api);

  return (
    <Stack space="space.300">
      <Heading as="h1" size="large">
        Pending reviews
      </Heading>
      {closedNotices.map((notice) => (
        <SectionMessage key={notice.reviewId} appearance="information">
          “{notice.reviewName}” has closed. Pending reviews can no longer be submitted.
        </SectionMessage>
      ))}
      {isLoading && <PageLoading label="Loading your reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && reviews.length === 0 && <Text>No pending reviews</Text>}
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
