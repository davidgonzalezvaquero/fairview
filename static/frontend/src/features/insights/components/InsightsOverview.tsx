import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import type { InsightsState } from '../hooks/useInsights';
import { InsightsContent } from './InsightsContent';
import { InsightsFilters } from './InsightsFilters';
import { PageLoading } from '../../../components/PageLoading';

export interface InsightsOverviewProps {
  readonly state: InsightsState;
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const InsightsOverview = (props: InsightsOverviewProps): ReactElement => {
  const { insights, themes, filter, setFilter } = props.state;
  const view = insights.data;

  return (
    <Stack space="space.200">
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Text size="small" color="color.text.subtle">
          Aggregated data only. Groups under 3 people are hidden.
        </Text>
        {view && <InsightsFilters options={view.filters} value={filter} onChange={setFilter} />}
      </Inline>
      {insights.isLoading && <PageLoading label="Loading insights" />}
      {insights.error && <SectionMessage appearance="error">{insights.error}</SectionMessage>}
      {/* While a new filter loads, the previous selection's figures would read as the new one. */}
      {view && !insights.isLoading && !insights.error && (
        <InsightsContent
          view={view}
          themes={themes}
          focusPersonKey={props.focusPersonKey}
          onViewAnswers={props.onViewAnswers}
        />
      )}
    </Stack>
  );
};
