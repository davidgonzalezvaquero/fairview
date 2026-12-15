import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import { useCallback, type ReactElement } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';
import { PageBreadcrumbs } from '../../../components/PageBreadcrumbs';
import { toPersonPath, type PersonRoute } from '../../../types/personRoute';
import { toReviewPath, toTeamReviewPath } from '../../../types/reviewRoute';
import { INSIGHTS_PATH, REVIEWS_PATH } from '../../../types/sectionPaths';
import { usePersonPosition } from '../hooks/usePersonPosition';
import { useRemoteResult } from '../../../hooks/useRemoteResult';
import { AnswersBody } from './AnswersBody';
import { AnswersHeader } from './AnswersHeader';
import { PersonPager } from './PersonPager';
import { PageLoading } from '../../../components/PageLoading';

export interface PersonAnswersProps {
  readonly api: InsightsApi;
  readonly route: PersonRoute;
  readonly onShowPerson: (personKey: string) => void;
  readonly onBack: () => void;
  readonly onBackToReviews: () => void;
}

export const PersonAnswers = (props: PersonAnswersProps): ReactElement => {
  const { api, route } = props;
  const { reviewId, personKey } = route;
  const load = useCallback(
    () => api.getPersonAnswers({ reviewId, personKey }),
    [api, reviewId, personKey],
  );
  const { data, error, isLoading } = useRemoteResult(load, 'Unable to load the answers');
  const person = isLoading || error ? undefined : data;
  const { reviewName, pager, error: positionError } = usePersonPosition(api, route);

  return (
    <Stack space="space.200">
      <PageBreadcrumbs
        crumbs={[
          route.base === 'insights'
            ? { text: 'Insights', path: INSIGHTS_PATH, onClick: props.onBackToReviews }
            : { text: 'Performance reviews', path: REVIEWS_PATH, onClick: props.onBackToReviews },
          ...(reviewName
            ? [
                {
                  text: reviewName,
                  path:
                    route.base === 'insights' ? toTeamReviewPath(reviewId) : toReviewPath(reviewId),
                  onClick: props.onBack,
                },
              ]
            : []),
          { text: 'Answers', path: toPersonPath(route) },
        ]}
      />
      <AnswersHeader
        person={person}
        action={
          <Inline space="space.100" alignBlock="center" shouldWrap>
            {/* On a reload or a direct link the frame has no focus and the browser rejects it. */}
            <Button autoFocus={document.hasFocus()} onClick={props.onBack}>
              Back to insights
            </Button>
            {pager && <PersonPager pager={pager} onShowPerson={props.onShowPerson} />}
          </Inline>
        }
      />
      {isLoading && <PageLoading label="Loading answers" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {positionError && <SectionMessage appearance="error">{positionError}</SectionMessage>}
      {person && <AnswersBody person={person} />}
    </Stack>
  );
};
