import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import { ReviewCard } from '../features/myReviews/components/ReviewCard';
import { useMyAssignments } from '../features/myReviews/hooks/useMyAssignments';
import type { AssessmentApi } from '../ports/AssessmentApi';

export interface MyReviewsPageProps {
  readonly api: AssessmentApi;
  readonly onOpenAssessment: (assignmentId: string) => void;
}

export const MyReviewsPage = ({ api, onOpenAssessment }: MyReviewsPageProps): ReactElement => {
  const { reviews, error, isLoading } = useMyAssignments(api);

  return (
    <Stack space="space.300">
      <Heading as="h1" size="large">
        My reviews
      </Heading>
      {isLoading && <Spinner label="Loading your reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && reviews.length === 0 && <Text>No pending reviews</Text>}
      {reviews.map((review) => (
        <ReviewCard key={review.reviewId} review={review} onOpenAssessment={onOpenAssessment} />
      ))}
    </Stack>
  );
};
