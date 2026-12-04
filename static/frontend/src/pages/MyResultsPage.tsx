import { useState, type ReactElement } from 'react';
import { MyResultDetail } from '../features/myReviews/components/MyResultDetail';
import { MyResults } from '../features/myReviews/components/MyResults';
import type { MyResultsApi } from '../ports/MyResultsApi';

export interface MyResultsPageProps {
  readonly api: MyResultsApi;
}

/** Results of the person's closed reviews, moved out of My reviews (Block 01). */
export const MyResultsPage = ({ api }: MyResultsPageProps): ReactElement => {
  // The detail is internal state, without URL. Once closed, the id says which row to focus.
  const [result, setResult] = useState<{ readonly reviewId: string; readonly isOpen: boolean }>();

  if (result?.isOpen) {
    return (
      <MyResultDetail
        api={api}
        reviewId={result.reviewId}
        onBack={() => setResult({ ...result, isOpen: false })}
      />
    );
  }

  return (
    <MyResults
      api={api}
      asPageTitle
      emptyMessage="No results yet"
      focusReviewId={result?.reviewId}
      onView={(reviewId) => setResult({ reviewId, isOpen: true })}
    />
  );
};
