import type { TeamView } from '@shared/types';
import { useEffect, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface TeamsState {
  readonly teams: readonly TeamView[];
  readonly error?: string;
  readonly isLoading: boolean;
}

export const useTeams = (api: FairviewApi): TeamsState => {
  const [teams, setTeams] = useState<readonly TeamView[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .listTeams()
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setTeams(result.value);
          setError(undefined);
        } else {
          setError(result.error.message);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load teams');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  return { teams, error, isLoading };
};
