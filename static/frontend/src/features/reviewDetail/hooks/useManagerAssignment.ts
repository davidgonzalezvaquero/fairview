import type { ReviewDetailView } from '@shared/types';
import { useCallback, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface ManagerOptionView {
  readonly label: string;
  readonly value: string;
}

export interface ManagerAssignment {
  readonly searchUsers: (query: string) => Promise<readonly ManagerOptionView[]>;
  readonly setManager: (personKey: string, managerAccountId: string | null) => Promise<void>;
  readonly isSaving: boolean;
  readonly error?: string;
  /** Set when the backend reassigned peers because the manager was one of them. */
  readonly recalculated: boolean;
}

export const RECALCULATED_NOTICE = 'Peers were reassigned because the manager was one of them.';

/** Searches manager candidates and saves the choice; the backend returns the whole review again. */
export const useManagerAssignment = (
  api: FairviewApi,
  reviewId: string,
  applyReview: (review: ReviewDetailView) => void,
): ManagerAssignment => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [recalculated, setRecalculated] = useState(false);

  const searchUsers = useCallback(
    async (query: string): Promise<readonly ManagerOptionView[]> => {
      const result = await api.searchUsers({ query });
      return result.ok
        ? result.value.users.map((user) => ({ label: user.displayName, value: user.accountId }))
        : [];
    },
    [api],
  );

  const setManager = useCallback(
    async (personKey: string, managerAccountId: string | null): Promise<void> => {
      setIsSaving(true);
      setError(undefined);
      setRecalculated(false);
      try {
        const result = await api.setManager({ reviewId, personKey, managerAccountId });
        if (result.ok) {
          applyReview(result.value.review);
          setRecalculated(result.value.recalculated);
        } else {
          setError(result.error.message);
        }
      } catch {
        setError('Unable to save the manager');
      } finally {
        setIsSaving(false);
      }
    },
    [api, reviewId, applyReview],
  );

  return { searchUsers, setManager, isSaving, error, recalculated };
};
