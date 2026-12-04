import { useCallback, useState } from 'react';
import type { ReviewDeleteApi } from '../../../ports/ReviewDeleteApi';

export interface DeleteReviewState {
  readonly isOpen: boolean;
  readonly isDeleting: boolean;
  readonly error?: string;
  readonly open: () => void;
  readonly cancel: () => void;
  readonly confirm: () => Promise<void>;
}

/** Shared by the review list (More actions) and the Draft detail header. */
export const useDeleteReview = (
  deleteApi: ReviewDeleteApi | undefined,
  reviewId: string,
  onDeleted: (reviewId: string) => void,
): DeleteReviewState => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const open = useCallback(() => {
    setError(undefined);
    setIsOpen(true);
  }, []);

  // The request cannot be aborted, so the dialog stays until it answers.
  const cancel = useCallback(() => {
    if (!isDeleting) setIsOpen(false);
  }, [isDeleting]);

  const confirm = useCallback(async (): Promise<void> => {
    if (!deleteApi) return;
    setIsDeleting(true);
    setError(undefined);
    try {
      const result = await deleteApi.deleteReview({ reviewId });
      if (result.ok) {
        setIsOpen(false);
        onDeleted(result.value.reviewId);
      } else {
        setError(result.error.message);
      }
    } catch {
      setError('Unable to delete the review');
    }
    setIsDeleting(false);
  }, [deleteApi, reviewId, onDeleted]);

  return { isOpen, isDeleting, error, open, cancel, confirm };
};
