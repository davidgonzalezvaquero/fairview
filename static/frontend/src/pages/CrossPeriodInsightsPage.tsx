import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { PageHeader } from '../components/PageHeader';
import { PageLoading } from '../components/PageLoading';
import { CrossPeriodContent } from '../features/crossPeriod/components/CrossPeriodContent';
import { CrossPeriodFilters } from '../features/crossPeriod/components/CrossPeriodFilters';
import { TeamReviewsBlock } from '../features/crossPeriod/components/TeamReviewsBlock';
import { useCrossPeriodInsights } from '../features/crossPeriod/hooks/useCrossPeriodInsights';
import type { CrossPeriodInsightsApi } from '../ports/CrossPeriodInsightsApi';
import type { InsightsApi } from '../ports/InsightsApi';

export interface CrossPeriodInsightsPageProps {
  readonly api: CrossPeriodInsightsApi;
  readonly insightsApi: InsightsApi;
  readonly onOpenTeamReview: (reviewId: string) => void;
  readonly onViewReviews?: () => void;
}

export const CrossPeriodInsightsPage = ({
  api,
  insightsApi,
  onOpenTeamReview,
  onViewReviews,
}: CrossPeriodInsightsPageProps): ReactElement => {
  const { filter, setFilter, insights, themes } = useCrossPeriodInsights(api);
  const view = insights.data;
  // The header and its filters keep the last view; the body waits for the new one.
  const body = insights.isLoading || insights.error ? undefined : view;

  return (
    <Stack space="space.300">
      <PageHeader
        title="Insights"
        description="Comparison across closed reviews"
        meta={
          view?.periodsText
            ? `${view.periodsText}. Only closed reviews with answers are included. Groups under 3 people are hidden. No rankings.`
            : 'Aggregated data only. Groups under 3 people are hidden. No rankings.'
        }
        actions={
          view && (
            <CrossPeriodFilters teams={view.filters.teams} value={filter} onChange={setFilter} />
          )
        }
      />
      <TeamReviewsBlock api={insightsApi} onOpenReview={onOpenTeamReview} />
      {body?.includesSampleData && (
        <SectionMessage appearance="information">
          Includes sample data. A Jira admin can remove it in Settings.
        </SectionMessage>
      )}
      {insights.isLoading && <PageLoading label="Loading insights" />}
      {insights.error && <SectionMessage appearance="error">{insights.error}</SectionMessage>}
      {body && <CrossPeriodContent view={body} themes={themes} onViewReviews={onViewReviews} />}
    </Stack>
  );
};
