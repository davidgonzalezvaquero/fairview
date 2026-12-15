import type { Result, ReviewDetailView } from '@shared/types';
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

type LoadReview = () => Promise<Result<ReviewDetailView | null>>;

/** The close can succeed and the response still fail: the stored review decides. */
const findClosed = async (load: LoadReview): Promise<ReviewDetailView | undefined> => {
  try {
    const result = await load();
    return result.ok && result.value?.status === 'CLOSED' ? result.value : undefined;
  } catch {
    return undefined;
  }
};

export const useCloseReview = (
  api: Pick<InsightsApi, 'closeReview'> | undefined,
  reviewId: string,
  onClosed: (review: ReviewDetailView) => void,
  loadReview: LoadReview,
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
    let closed: ReviewDetailView | undefined;
    let failure = 'Unable to close the review';
    try {
      const result = await api.closeReview({ reviewId });
      if (result.ok) closed = result.value;
      else failure = result.error.message;
    } catch {
      // The generic message stays.
    }
    closed ??= await findClosed(loadReview);
    if (closed) {
      onClosed(closed);
      setIsOpen(false);
    } else {
      setError(failure);
    }
    setIsClosing(false);
  }, [api, reviewId, onClosed, loadReview]);

  return { isOpen, isClosing, error, open, cancel, confirm };
};
