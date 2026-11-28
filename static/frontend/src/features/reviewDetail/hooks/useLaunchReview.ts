import type { ReviewDetailView } from '@shared/types';
import { useCallback, useState } from 'react';
import type { ReviewLaunchApi } from '../../../ports/ReviewLaunchApi';

export interface LaunchReviewState {
  readonly isOpen: boolean;
  readonly isLaunching: boolean;
  readonly error?: string;
  readonly open: () => void;
  readonly cancel: () => void;
  readonly confirm: () => Promise<void>;
}

export const useLaunchReview = (
  launchApi: ReviewLaunchApi | undefined,
  reviewId: string,
  onLaunched: (review: ReviewDetailView) => void,
): LaunchReviewState => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const open = useCallback(() => {
    setError(undefined);
    setIsOpen(true);
  }, []);

  // The request cannot be aborted, so the dialog stays until it answers.
  const cancel = useCallback(() => {
    if (!isLaunching) setIsOpen(false);
  }, [isLaunching]);

  const confirm = useCallback(async (): Promise<void> => {
    if (!launchApi) return;
    setIsLaunching(true);
    setError(undefined);
    try {
      const result = await launchApi.launchReview({ reviewId });
      if (result.ok) {
        onLaunched(result.value);
        setIsOpen(false);
      } else {
        setError(result.error.message);
      }
    } catch {
      setError('Unable to launch the review');
    }
    setIsLaunching(false);
  }, [launchApi, reviewId, onLaunched]);

  return { isOpen, isLaunching, error, open, cancel, confirm };
};
