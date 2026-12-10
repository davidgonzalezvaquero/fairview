import type {
  InsightsFilter,
  ReviewInsightsView,
  ReviewSentenceKey,
  ReviewThemesView,
} from '@shared/types';
import { useCallback, useState } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';
import { useRemoteResult, type RemoteResult } from './useRemoteResult';
import { toSummaries, type Summaries } from './useSummaries';

export interface InsightsState {
  readonly filter: InsightsFilter;
  readonly setFilter: (filter: InsightsFilter) => void;
  readonly insights: RemoteResult<ReviewInsightsView>;
  readonly themes: RemoteResult<ReviewThemesView>;
  readonly summaries: Summaries<ReviewSentenceKey>;
}

/** Themes have their own request so the LLM never delays the rest of the tab. */
export const useInsights = (
  api: InsightsApi,
  reviewId: string,
  initialFilter: InsightsFilter = {},
): InsightsState => {
  const [filter, setFilter] = useState<InsightsFilter>(initialFilter);

  const loadInsights = useCallback(
    () => api.getInsights({ reviewId, ...filter }),
    [api, reviewId, filter],
  );
  const loadThemes = useCallback(
    () => api.getReviewThemes({ reviewId, ...filter }),
    [api, reviewId, filter],
  );

  const loadSummaries = useCallback(
    () => api.getReviewSummaries({ reviewId, ...filter }),
    [api, reviewId, filter],
  );
  const summaries = useRemoteResult(loadSummaries, 'Unable to load summaries');

  return {
    filter,
    setFilter,
    insights: useRemoteResult(loadInsights, 'Unable to load insights'),
    themes: useRemoteResult(loadThemes, 'Unable to load themes'),
    summaries: toSummaries(summaries),
  };
};
