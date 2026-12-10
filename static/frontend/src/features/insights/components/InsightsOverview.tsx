import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import type { InsightsState } from '../hooks/useInsights';
import { InsightsContent } from './InsightsContent';
import { InsightsFilters } from './InsightsFilters';

export interface InsightsOverviewProps {
  readonly state: InsightsState;
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const InsightsOverview = (props: InsightsOverviewProps): ReactElement => {
  const { insights, themes, summaries, filter, setFilter } = props.state;
  const view = insights.data;

  return (
    <Stack space="space.200">
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Text size="small" color="color.text.subtle">
          Aggregated data only. Groups under 3 people are hidden. No rankings.
        </Text>
        {view && <InsightsFilters options={view.filters} value={filter} onChange={setFilter} />}
      </Inline>
      {insights.isLoading && <Spinner label="Loading insights" />}
      {insights.error && <SectionMessage appearance="error">{insights.error}</SectionMessage>}
      {view && !insights.error && (
        <InsightsContent
          view={view}
          themes={themes}
          summaries={summaries}
          focusPersonKey={props.focusPersonKey}
          onViewAnswers={props.onViewAnswers}
        />
      )}
    </Stack>
  );
};
