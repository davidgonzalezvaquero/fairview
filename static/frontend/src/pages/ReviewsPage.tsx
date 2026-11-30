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
import type { FairviewApi } from '../ports/FairviewApi';
import type { InsightsApi } from '../ports/InsightsApi';
import type { ReviewLaunchApi } from '../ports/ReviewLaunchApi';
import type { PersonRoute } from '../types/personRoute';

type View =
  | { readonly kind: 'list' }
  | { readonly kind: 'new' }
  | { readonly kind: 'edit'; readonly id: string }
  | { readonly kind: 'detail'; readonly id: string };

export interface ReviewsPageProps {
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly insightsApi: InsightsApi;
  /** Set when coming back from a person page: opens that review on Insights. */
  readonly returnTo?: PersonRoute;
  readonly onOpenAnswers: (route: PersonRoute) => void;
}

export const ReviewsPage = (props: ReviewsPageProps): ReactElement => {
  const { api, launchApi, insightsApi, onOpenAnswers } = props;
  const [returnTo, setReturnTo] = useState(props.returnTo);
  const [view, setView] = useState<View>(
    returnTo ? { kind: 'detail', id: returnTo.reviewId } : { kind: 'list' },
  );
  const { reviews, error, isLoading, reload } = useReviews(api);

  if (view.kind === 'new') {
    return (
      <ReviewWizard
        api={api}
        onCancel={() => setView({ kind: 'list' })}
        onSaved={(id) => {
          reload();
          setView({ kind: 'detail', id });
        }}
      />
    );
  }

  if (view.kind === 'edit') {
    return (
      <ReviewWizard
        api={api}
        reviewId={view.id}
        onCancel={() => setView({ kind: 'detail', id: view.id })}
        onSaved={(id) => {
          reload();
          setView({ kind: 'detail', id });
        }}
      />
    );
  }

  if (view.kind === 'detail') {
    const back = returnTo?.reviewId === view.id ? returnTo : undefined;
    return (
      <ReviewDetail
        api={api}
        launchApi={launchApi}
        insightsApi={insightsApi}
        reviewId={view.id}
        initialFilter={back && { teamId: back.teamId, projectKey: back.projectKey }}
        focusPersonKey={back?.personKey}
        onOpenAnswers={(personKey, filter) =>
          onOpenAnswers({ reviewId: view.id, personKey, ...filter })
        }
        onBack={() => {
          setReturnTo(undefined);
          reload();
          setView({ kind: 'list' });
        }}
        onEdit={(id) => setView({ kind: 'edit', id })}
      />
    );
  }

  return (
    <Stack space="space.300">
      <Inline space="space.200" spread="space-between" alignBlock="center">
        <Heading as="h1" size="large">
          Reviews
        </Heading>
        <Button appearance="primary" onClick={() => setView({ kind: 'new' })}>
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
                  <TextLink key="name" onClick={() => setView({ kind: 'detail', id: review.id })}>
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
