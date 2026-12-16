import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import { useState, type ReactElement } from 'react';
import { AppEmptyState } from '../components/AppEmptyState';
import { PageHeader } from '../components/PageHeader';
import { PageLoading } from '../components/PageLoading';
import { ReviewDetail } from '../features/reviewDetail/ReviewDetail';
import { ReviewsTable } from '../features/reviews/components/ReviewsTable';
import { useReviewList } from '../features/reviews/hooks/useReviewList';
import { useReviews } from '../features/reviews/hooks/useReviews';
import { ReviewWizard } from '../features/reviewWizard/ReviewWizard';
import { useAppHref } from '../hooks/useAppHref';
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { NavigationPort } from '../ports/NavigationPort';
import type { ReviewDeleteApi } from '../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import type { PersonRoute } from '../types/personRoute';

export interface ReviewsPageProps {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly insightsApi: InsightsApi;
  readonly navigationPort: NavigationPort;
  /** The review the URL points to; without it, the list. */
  readonly reviewId?: string;
  readonly onOpenReview: (id: string) => void;
  readonly onOpenList: () => void;
  /** Set when coming back from a person page: keeps its filters and person. */
  readonly returnTo?: PersonRoute;
  readonly onOpenAnswers: (route: PersonRoute) => void;
}

/** The wizard has no URL of its own: it covers the list or the detail underneath. */
type Wizard = 'new' | 'edit';

export const ReviewsPage = (props: ReviewsPageProps): ReactElement => {
  const {
    api,
    launchApi,
    deleteApi,
    insightsApi,
    reviewId,
    returnTo,
    onOpenReview,
    onOpenAnswers,
  } = props;
  const [wizard, setWizard] = useState<Wizard | undefined>();
  const { reviews, error, isLoading, reload } = useReviews(api);
  const appHref = useAppHref(props.navigationPort);
  const list = useReviewList();

  if (wizard) {
    return (
      <ReviewWizard
        api={api}
        reviewId={wizard === 'edit' ? reviewId : undefined}
        onCancel={() => setWizard(undefined)}
        // An edited review is already on its URL; a new one has to go to it.
        onSaved={(id) => (wizard === 'edit' ? setWizard(undefined) : onOpenReview(id))}
      />
    );
  }

  if (reviewId) {
    const back = returnTo?.reviewId === reviewId ? returnTo : undefined;
    return (
      <ReviewDetail
        api={api}
        launchApi={launchApi}
        deleteApi={deleteApi}
        insightsApi={insightsApi}
        reviewId={reviewId}
        initialFilter={back && { teamId: back.teamId, projectKey: back.projectKey }}
        focusPersonKey={back?.personKey}
        onOpenAnswers={(personKey, filter) =>
          onOpenAnswers({ base: 'reviews', reviewId, personKey, ...filter })
        }
        onBack={props.onOpenList}
        onEdit={() => setWizard('edit')}
        onDeleted={props.onOpenList}
      />
    );
  }

  const hasNoReviews = !isLoading && !error && reviews.length === 0;
  const newReviewButton = (
    <Button appearance="primary" onClick={() => setWizard('new')}>
      New performance review
    </Button>
  );

  return (
    <Stack space="space.300">
      {/* Without reviews the button moves to the empty state: one primary action on screen. */}
      <PageHeader title="Performance reviews" actions={!hasNoReviews && newReviewButton} />
      {isLoading && <PageLoading label="Loading reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {hasNoReviews && (
        <AppEmptyState
          illustration="reviews"
          title="Run your first fair review"
          description="Choose the teams and dates. Fairview suggests peers and evidence from the Teamwork Graph, and you can check everything before launching."
          primaryAction={newReviewButton}
        />
      )}
      {!isLoading && !error && reviews.length > 0 && (
        <ReviewsTable
          reviews={reviews}
          list={list}
          api={api}
          launchApi={launchApi}
          deleteApi={deleteApi}
          insightsApi={insightsApi}
          onOpenReview={onOpenReview}
          appHref={appHref}
          onChanged={reload}
        />
      )}
    </Stack>
  );
};
