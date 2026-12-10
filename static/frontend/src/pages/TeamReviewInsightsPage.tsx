import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import { useCallback, type ReactElement } from 'react';
import { PageBreadcrumbs } from '../components/PageBreadcrumbs';
import { PageHeader } from '../components/PageHeader';
import { StatusLozenge } from '../components/StatusLozenge';
import { toTeamReviewPath } from '../types/reviewRoute';
import { INSIGHTS_PATH } from '../types/sectionPaths';
import { InsightsTab } from '../features/insights/InsightsTab';
import { useRemoteResult } from '../features/insights/hooks/useRemoteResult';
import type { InsightsApi } from '../ports/InsightsApi';
import type { PersonRoute } from '../types/personRoute';

export interface TeamReviewInsightsPageProps {
  readonly api: InsightsApi;
  readonly reviewId: string;
  /** Set when coming back from a person page: keeps its filters and person. */
  readonly returnTo?: PersonRoute;
  readonly onOpenAnswers: (route: PersonRoute) => void;
  readonly onBack: () => void;
}

/** A review of the user's team, seen from Insights: no tabs and no review actions. */
export const TeamReviewInsightsPage = ({
  api,
  reviewId,
  returnTo,
  onOpenAnswers,
  onBack,
}: TeamReviewInsightsPageProps): ReactElement => {
  const load = useCallback(() => api.getInsights({ reviewId }), [api, reviewId]);
  const { data, error } = useRemoteResult(load, 'Unable to load insights');
  const back =
    returnTo?.base === 'insights' && returnTo.reviewId === reviewId ? returnTo : undefined;

  return (
    <Stack space="space.300">
      {data ? (
        <PageHeader
          title={data.reviewName}
          breadcrumbs={[
            { text: 'Insights', path: INSIGHTS_PATH, onClick: onBack },
            { text: data.reviewName, path: toTeamReviewPath(reviewId) },
          ]}
          titleAfter={<StatusLozenge status={data.status} />}
        />
      ) : (
        <PageBreadcrumbs crumbs={[{ text: 'Insights', path: INSIGHTS_PATH, onClick: onBack }]} />
      )}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      <InsightsTab
        api={api}
        reviewId={reviewId}
        initialFilter={back && { teamId: back.teamId, projectKey: back.projectKey }}
        focusPersonKey={back?.personKey}
        onViewAnswers={(personKey, filter) =>
          onOpenAnswers({ base: 'insights', reviewId, personKey, ...filter })
        }
      />
    </Stack>
  );
};
