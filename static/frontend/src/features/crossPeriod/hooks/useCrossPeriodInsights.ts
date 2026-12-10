import type {
  CrossPeriodFilter,
  CrossPeriodInsightsView,
  CrossPeriodSentenceKey,
  CrossPeriodThemesView,
} from '@shared/types';
import { useCallback, useState } from 'react';
import type { CrossPeriodInsightsApi } from '../../../ports/CrossPeriodInsightsApi';
import { useRemoteResult, type RemoteResult } from '../../insights/hooks/useRemoteResult';
import { toSummaries, type Summaries } from '../../insights/hooks/useSummaries';

export interface CrossPeriodState {
  readonly filter: CrossPeriodFilter;
  readonly setFilter: (filter: CrossPeriodFilter) => void;
  readonly insights: RemoteResult<CrossPeriodInsightsView>;
  readonly themes: RemoteResult<CrossPeriodThemesView>;
  readonly summaries: Summaries<CrossPeriodSentenceKey>;
}

/** Themes have their own request so the LLM never delays the rest of the page. */
export const useCrossPeriodInsights = (api: CrossPeriodInsightsApi): CrossPeriodState => {
  const [filter, setFilter] = useState<CrossPeriodFilter>({ range: 'LAST_3_REVIEWS' });

  const loadInsights = useCallback(() => api.getCrossPeriodInsights(filter), [api, filter]);
  const loadThemes = useCallback(() => api.getCrossPeriodThemes(filter), [api, filter]);

  const loadSummaries = useCallback(() => api.getCrossPeriodSummaries(filter), [api, filter]);
  const summaries = useRemoteResult(loadSummaries, 'Unable to load summaries');

  return {
    filter,
    setFilter,
    insights: useRemoteResult(loadInsights, 'Unable to load insights'),
    themes: useRemoteResult(loadThemes, 'Unable to load themes'),
    summaries: toSummaries(summaries),
  };
};
