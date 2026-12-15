import type { ReviewDetailView } from '@shared/types';
import { useCallback, useEffect, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { logClientError } from '../../../utils/logClientError';

export interface ReviewDetailState {
  readonly review?: ReviewDetailView;
  readonly error?: string;
  readonly isLoading: boolean;
  readonly refresh: () => void;
  /** Replaces the loaded review with a newer view returned by the backend. */
  readonly applyReview: (review: ReviewDetailView) => void;
  readonly removePeer: (assignmentId: string) => Promise<void>;
}

export const useReviewDetail = (api: FairviewApi, id: string): ReviewDetailState => {
  const [review, setReview] = useState<ReviewDetailView | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    api
      .getReview({ id })
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setReview(result.value ?? undefined);
          setError(undefined);
        } else {
          setError(result.error.message);
        }
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        logClientError('useReviewDetail failed', cause);
        setError('Unable to load the review');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, id, version]);

  const removePeer = useCallback(
    async (assignmentId: string): Promise<void> => {
      try {
        const result = await api.removePeer({ assignmentId });
        if (result.ok) {
          setReview(result.value);
          setError(undefined);
        } else {
          setError(result.error.message);
        }
      } catch (cause: unknown) {
        logClientError('removePeer failed', cause);
        setError('Unable to remove the peer');
      }
    },
    [api],
  );

  return { review, error, isLoading, refresh, applyReview: setReview, removePeer };
};
