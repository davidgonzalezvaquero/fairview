import type { TeamView } from '@shared/types';
import { useEffect, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface TeamsState {
  readonly teams: readonly TeamView[];
  readonly error?: string;
  readonly isLoading: boolean;
  readonly retry: () => void;
}

export const useTeams = (api: FairviewApi): TeamsState => {
  const [teams, setTeams] = useState<readonly TeamView[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);

  const [attempt, setAttempt] = useState(0);

  const retry = (): void => {
    setError(undefined);
    setIsLoading(true);
    setAttempt((current) => current + 1);
  };

  useEffect(() => {
    let active = true;
    api
      .listTeams()
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          console.log(result.value);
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
  }, [api, attempt]);

  return { teams, error, isLoading, retry };
};
