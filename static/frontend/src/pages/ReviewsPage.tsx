import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { Card } from '../components/Card';
import { ReviewDetail } from '../features/reviewDetail/ReviewDetail';
import { ReviewsTable } from '../features/reviews/components/ReviewsTable';
import { useReviews } from '../features/reviews/hooks/useReviews';
import { ReviewWizard } from '../features/reviewWizard/ReviewWizard';
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { NavigationPort } from '../ports/NavigationPort';
import type { ReviewDeleteApi } from '../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import type { PersonRoute } from '../types/personRoute';
import { PageLoading } from '../components/PageLoading';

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
  const { api, launchApi, deleteApi, insightsApi, reviewId, returnTo, onOpenReview, onOpenAnswers } =
    props;
  const [wizard, setWizard] = useState<Wizard | undefined>();
  const { reviews, error, isLoading, reload } = useReviews(api);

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
        onOpenAnswers={(personKey, filter) => onOpenAnswers({ base: 'reviews', reviewId, personKey, ...filter })}
        onBack={props.onOpenList}
        onEdit={() => setWizard('edit')}
        onDeleted={props.onOpenList}
      />
    );
  }

  return (
    <Stack space="space.300">
      <Inline space="space.200" spread="space-between" alignBlock="center">
        <Heading as="h1" size="large">
          Performance reviews
        </Heading>
        <Button appearance="primary" onClick={() => setWizard('new')}>
          New performance review
        </Button>
      </Inline>
      {isLoading && <PageLoading label="Loading reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && (
        <Card>
          <ReviewsTable
            reviews={reviews}
            api={api}
            launchApi={launchApi}
            deleteApi={deleteApi}
            insightsApi={insightsApi}
            onOpenReview={onOpenReview}
            onChanged={reload}
          />
        </Card>
      )}

    </Stack>
  );
};
