import type { TeamReviewView } from '@shared/types';
import { useCallback } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';
import { useRemoteResult } from '../../insights/hooks/useRemoteResult';

export interface TeamReviewsState {
  readonly reviews: readonly TeamReviewView[];
  readonly error?: string;
}

/** The Open and Closed reviews where someone reports to the current user. */
export const useTeamReviews = (api: InsightsApi): TeamReviewsState => {
  const load = useCallback(() => api.listTeamReviews(), [api]);
  const { data, error } = useRemoteResult(load, 'Unable to load your team reviews');
  return { reviews: data ?? [], error };
};
