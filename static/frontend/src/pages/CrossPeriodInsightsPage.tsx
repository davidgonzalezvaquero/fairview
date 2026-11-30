import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import { CrossPeriodContent } from '../features/crossPeriod/components/CrossPeriodContent';
import { CrossPeriodFilters } from '../features/crossPeriod/components/CrossPeriodFilters';
import { useCrossPeriodInsights } from '../features/crossPeriod/hooks/useCrossPeriodInsights';
import type { CrossPeriodInsightsApi } from '../ports/CrossPeriodInsightsApi';

export interface CrossPeriodInsightsPageProps {
  readonly api: CrossPeriodInsightsApi;
}

export const CrossPeriodInsightsPage = ({ api }: CrossPeriodInsightsPageProps): ReactElement => {
  const { filter, setFilter, insights, themes } = useCrossPeriodInsights(api);
  const view = insights.data;

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading as="h1" size="large">
          Insights
        </Heading>
        <Text color="color.text.subtle">Comparison across closed reviews</Text>
      </Stack>
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Text size="small" color="color.text.subtle">
          Aggregated data only. Groups under 3 people are hidden. No rankings.
        </Text>
        {view && (
          <CrossPeriodFilters teams={view.filters.teams} value={filter} onChange={setFilter} />
        )}
      </Inline>
      {insights.isLoading && <Spinner label="Loading insights" />}
      {insights.error && <SectionMessage appearance="error">{insights.error}</SectionMessage>}
      {view && !insights.error && <CrossPeriodContent view={view} themes={themes} />}
    </Stack>
  );
};
