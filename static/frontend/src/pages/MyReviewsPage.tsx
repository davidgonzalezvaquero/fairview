import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import { useState, type ReactElement } from 'react';
import { MyResultDetail } from '../features/myReviews/components/MyResultDetail';
import { MyResults } from '../features/myReviews/components/MyResults';
import { ReviewCard } from '../features/myReviews/components/ReviewCard';
import { useMyAssignments } from '../features/myReviews/hooks/useMyAssignments';
import type { AssessmentApi } from '../ports/AssessmentApi';
import type { MyResultsApi } from '../ports/MyResultsApi';

export interface MyReviewsPageProps {
  readonly api: AssessmentApi;
  readonly resultsApi: MyResultsApi;
  readonly onOpenAssessment: (assignmentId: string) => void;
}

export const MyReviewsPage = (props: MyReviewsPageProps): ReactElement => {
  const { reviews, error, isLoading } = useMyAssignments(props.api);
  // The detail is internal state, without URL. Once closed, the id says which row to focus.
  const [result, setResult] = useState<{ readonly reviewId: string; readonly isOpen: boolean }>();

  if (result?.isOpen) {
    return (
      <MyResultDetail
        api={props.resultsApi}
        reviewId={result.reviewId}
        onBack={() => setResult({ ...result, isOpen: false })}
      />
    );
  }

  return (
    <Stack space="space.300">
      <Heading as="h1" size="large">
        My reviews
      </Heading>
      {isLoading && <Spinner label="Loading your reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && reviews.length === 0 && <Text>No pending reviews</Text>}
      {reviews.map((review) => (
        <ReviewCard
          key={review.reviewId}
          review={review}
          onOpenAssessment={props.onOpenAssessment}
        />
      ))}
      <MyResults
        api={props.resultsApi}
        focusReviewId={result?.reviewId}
        onView={(reviewId) => setResult({ reviewId, isOpen: true })}
      />
    </Stack>
  );
};
