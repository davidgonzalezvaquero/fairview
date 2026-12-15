import type { ReviewSummaryView } from '@shared/types';
import { useCallback, useEffect, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { logClientError } from '../../../utils/logClientError';

export interface ReviewsState {
  readonly reviews: readonly ReviewSummaryView[];
  readonly error?: string;
  readonly isLoading: boolean;
  readonly reload: () => void;
}

export const useReviews = (api: FairviewApi): ReviewsState => {
  const [reviews, setReviews] = useState<readonly ReviewSummaryView[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    api
      .listReviews()
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setReviews(result.value);
          setError(undefined);
        } else {
          setError(result.error.message);
        }
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        logClientError('useReviews failed', cause);
        setError('Unable to load reviews');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, version]);

  return { reviews, error, isLoading, reload };
};
