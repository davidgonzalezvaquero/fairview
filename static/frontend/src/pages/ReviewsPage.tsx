import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import ProgressBar from '@atlaskit/progress-bar/progress-bar';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { Card } from '../components/Card';
import { DataTable, TableRow } from '../components/DataTable';
import { StatusLozenge } from '../components/StatusLozenge';
import { TextLink } from '../components/TextLink';
import { ReviewDetail } from '../features/reviewDetail/ReviewDetail';
import { useReviews } from '../features/reviews/hooks/useReviews';
import { formatPeriod } from '../features/reviews/utils/format';
import { ReviewWizard } from '../features/reviewWizard/ReviewWizard';
import { useShareLink } from '../hooks/useShareLink';
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { NavigationPort } from '../ports/NavigationPort';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import type { PersonRoute } from '../types/personRoute';
import { toReviewPath } from '../types/reviewRoute';

export interface ReviewsPageProps {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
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
  const { api, launchApi, insightsApi, reviewId, returnTo, onOpenReview, onOpenAnswers } = props;
  const [wizard, setWizard] = useState<Wizard | undefined>();
  const { reviews, error, isLoading } = useReviews(api);
  const share = useShareLink(props.navigationPort, reviewId && toReviewPath(reviewId));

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
        insightsApi={insightsApi}
        reviewId={reviewId}
        initialFilter={back && { teamId: back.teamId, projectKey: back.projectKey }}
        focusPersonKey={back?.personKey}
        onOpenAnswers={(personKey, filter) => onOpenAnswers({ base: 'reviews', reviewId, personKey, ...filter })}
        onBack={props.onOpenList}
        onEdit={() => setWizard('edit')}
        onShare={share}
      />
    );
  }

  return (
    <Stack space="space.300">
      <Inline space="space.200" spread="space-between" alignBlock="center">
        <Heading as="h1" size="large">
          Reviews
        </Heading>
        <Button appearance="primary" onClick={() => setWizard('new')}>
          + Create review
        </Button>
      </Inline>
      {isLoading && <Spinner label="Loading reviews" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {!isLoading && !error && (
        <Card>
          <DataTable
            label="Reviews"
            headers={['Review', 'Period', 'People', 'Completed', 'Status']}
          >
            {reviews.map((review) => (
              <TableRow
                key={review.id}
                cells={[
                  <TextLink key="name" onClick={() => onOpenReview(review.id)}>
                    {review.name}
                  </TextLink>,
                  <Text key="period">{formatPeriod(review.periodFrom, review.periodTo)}</Text>,
                  <Text key="people">{review.peopleCount}</Text>,
                  <Box key="completed">
                    <Stack space="space.050">
                      {review.completion.percentage === null ? (
                        <Text>—</Text>
                      ) : (
                        <>
                          <ProgressBar
                            value={review.completion.percentage / 100}
                            ariaLabel={`${review.name} completed`}
                          />
                          <Text size="small">{review.completion.percentage}%</Text>
                        </>
                      )}
                    </Stack>
                  </Box>,
                  <StatusLozenge key="status" status={review.status} />,
                ]}
              />
            ))}
          </DataTable>
        </Card>
      )}
    </Stack>
  );
};
