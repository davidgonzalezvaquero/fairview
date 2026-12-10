import type { ReactElement } from 'react';
import { MyResultDetail } from '../features/myReviews/components/MyResultDetail';
import { MyResults } from '../features/myReviews/components/MyResults';
import type { MyResultsApi } from '../ports/MyResultsApi';

export interface MyResultsPageProps {
  readonly api: MyResultsApi;
  /** The result the URL points to (`/my-results/<reviewId>`), if any. */
  readonly reviewId: string | undefined;
  /** The row to focus when coming back from a result. */
  readonly focusReviewId: string | undefined;
  readonly onOpenResult: (reviewId: string) => void;
  readonly onOpenList: () => void;
}

/** Results of the person's closed reviews, moved out of My reviews (Block 01). */
export const MyResultsPage = (props: MyResultsPageProps): ReactElement =>
  props.reviewId === undefined ? (
    <MyResults
      api={props.api}
      asPageTitle
      emptyMessage="No results yet"
      focusReviewId={props.focusReviewId}
      onView={props.onOpenResult}
    />
  ) : (
    <MyResultDetail api={props.api} reviewId={props.reviewId} onBack={props.onOpenList} />
  );
