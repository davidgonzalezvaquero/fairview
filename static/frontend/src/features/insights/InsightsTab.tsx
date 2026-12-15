import type { InsightsFilter } from '@shared/types';
import type { ReactElement } from 'react';
import type { InsightsApi } from '../../ports/InsightsApi';
import { InsightsOverview } from './components/InsightsOverview';
import { useInsights } from './hooks/useInsights';

export interface InsightsTabProps {
  readonly api: InsightsApi;
  readonly reviewId: string;
  readonly initialFilter?: InsightsFilter;
  /** Row that receives focus when coming back from a person page. */
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string, filter: InsightsFilter) => void;
}

/** Insights of an Open or Closed review. */
export const InsightsTab = (props: InsightsTabProps): ReactElement => {
  const state = useInsights(props.api, props.reviewId, props.initialFilter);

  return (
    <InsightsOverview
      state={state}
      focusPersonKey={props.focusPersonKey}
      onViewAnswers={(personKey) => props.onViewAnswers(personKey, state.filter)}
    />
  );
};
