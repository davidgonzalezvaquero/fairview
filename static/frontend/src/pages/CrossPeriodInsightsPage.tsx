import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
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
}

export const CrossPeriodInsightsPage = ({
  api,
  insightsApi,
  onOpenTeamReview,
}: CrossPeriodInsightsPageProps): ReactElement => {
  const { filter, setFilter, insights, themes, summaries } = useCrossPeriodInsights(api);
  const view = insights.data;

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading as="h1" size="large">
          Insights
        </Heading>
        <Text color="color.text.subtle">Comparison across closed reviews</Text>
      </Stack>
      <TeamReviewsBlock api={insightsApi} onOpenReview={onOpenTeamReview} />
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Text size="small" color="color.text.subtle">
          {view?.periodsText
            ? `${view.periodsText}. Only closed reviews with answers are included. Groups under 3 people are hidden. No rankings.`
            : 'Aggregated data only. Groups under 3 people are hidden. No rankings.'}
        </Text>
        {view && (
          <CrossPeriodFilters teams={view.filters.teams} value={filter} onChange={setFilter} />
        )}
      </Inline>
      {view?.includesSampleData && (
        <SectionMessage appearance="information">
          Includes sample data. A Jira admin can remove it in Settings.
        </SectionMessage>
      )}
      {insights.isLoading && <Spinner label="Loading insights" />}
      {insights.error && <SectionMessage appearance="error">{insights.error}</SectionMessage>}
      {view && !insights.error && (
        <CrossPeriodContent view={view} themes={themes} summaries={summaries} />
      )}
    </Stack>
  );
};
