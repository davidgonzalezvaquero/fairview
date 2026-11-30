import type { ReviewDetailView } from '@shared/types';
import { useCallback, useState } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';

export interface CloseReviewState {
  readonly isOpen: boolean;
  readonly isClosing: boolean;
  readonly error?: string;
  readonly open: () => void;
  readonly cancel: () => void;
  readonly confirm: () => Promise<void>;
}

export const useCloseReview = (
  api: Pick<InsightsApi, 'closeReview'> | undefined,
  reviewId: string,
  onClosed: (review: ReviewDetailView) => void,
): CloseReviewState => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const open = useCallback(() => {
    setError(undefined);
    setIsOpen(true);
  }, []);

  // The request cannot be aborted, so the dialog stays until it answers.
  const cancel = useCallback(() => {
    if (!isClosing) setIsOpen(false);
  }, [isClosing]);

  const confirm = useCallback(async (): Promise<void> => {
    if (!api) return;
    setIsClosing(true);
    setError(undefined);
    try {
      const result = await api.closeReview({ reviewId });
      if (result.ok) {
        onClosed(result.value);
        setIsOpen(false);
      } else {
        setError(result.error.message);
      }
    } catch {
      setError('Unable to close the review');
    }
    setIsClosing(false);
  }, [api, reviewId, onClosed]);

  return { isOpen, isClosing, error, open, cancel, confirm };
};
