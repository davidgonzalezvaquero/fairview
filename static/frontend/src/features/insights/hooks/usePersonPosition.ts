import { useCallback } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';
import type { PersonRoute } from '../../../types/personRoute';
import { useRemoteResult } from '../../../hooks/useRemoteResult';

export interface PagerView {
  readonly position: number;
  readonly total: number;
  readonly previousKey?: string;
  readonly nextKey?: string;
}

export interface PersonPosition {
  readonly reviewName?: string;
  readonly error?: string;
  /** Absent while loading or when the person is not in the filtered table. */
  readonly pager?: PagerView;
}

/** Neighbours of a person in `Ratings by person`, in the order the backend sends. */
export const usePersonPosition = (api: InsightsApi, route: PersonRoute): PersonPosition => {
  const { reviewId, teamId, projectKey, personKey } = route;
  const load = useCallback(
    () => api.getInsights({ reviewId, teamId, projectKey }),
    [api, reviewId, teamId, projectKey],
  );
  const { data, error } = useRemoteResult(load, 'Unable to load insights');
  const people = data?.people ?? [];
  const index = people.findIndex((person) => person.personKey === personKey);
  const pager: PagerView | undefined =
    index < 0
      ? undefined
      : {
          position: index + 1,
          total: people.length,
          previousKey: people[index - 1]?.personKey,
          nextKey: people[index + 1]?.personKey,
        };

  return { reviewName: data?.reviewName, error, pager };
};
