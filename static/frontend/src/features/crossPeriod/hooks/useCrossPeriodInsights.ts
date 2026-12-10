import type {
  CrossPeriodFilter,
  CrossPeriodInsightsView,
  CrossPeriodThemesView,
} from '@shared/types';
import { useCallback, useState } from 'react';
import type { CrossPeriodInsightsApi } from '../../../ports/CrossPeriodInsightsApi';
import { useRemoteResult, type RemoteResult } from '../../insights/hooks/useRemoteResult';

export interface CrossPeriodState {
  readonly filter: CrossPeriodFilter;
  readonly setFilter: (filter: CrossPeriodFilter) => void;
  readonly insights: RemoteResult<CrossPeriodInsightsView>;
  readonly themes: RemoteResult<CrossPeriodThemesView>;
}

/** Themes have their own request so the LLM never delays the rest of the page. */
export const useCrossPeriodInsights = (api: CrossPeriodInsightsApi): CrossPeriodState => {
  const [filter, setFilter] = useState<CrossPeriodFilter>({ range: 'LAST_3_REVIEWS' });

  const loadInsights = useCallback(() => api.getCrossPeriodInsights(filter), [api, filter]);
  const loadThemes = useCallback(() => api.getCrossPeriodThemes(filter), [api, filter]);

  return {
    filter,
    setFilter,
    insights: useRemoteResult(loadInsights, 'Unable to load insights'),
    themes: useRemoteResult(loadThemes, 'Unable to load themes'),
  };
};
