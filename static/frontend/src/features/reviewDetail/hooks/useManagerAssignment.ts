import type { ReviewDetailView } from '@shared/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface ManagerOptionView {
  readonly label: string;
  readonly value: string;
}

export interface ManagerAssignment {
  /** The same first people of the site for every row, read once when the tab opens. */
  readonly defaultOptions: readonly ManagerOptionView[];
  readonly searchUsers: (query: string) => Promise<readonly ManagerOptionView[]>;
  /** `null` removes the manager. The row shows the choice at once, before the save ends. */
  readonly setManager: (personKey: string, option: ManagerOptionView | null) => void;
  /** The manager name a row shows while its save runs: `null` while it is being removed. */
  readonly pendingName: (personKey: string) => string | null | undefined;
  readonly isSaving: (personKey: string) => boolean;
  readonly error?: string;
  /** Set when the backend reassigned peers because the manager was one of them. */
  readonly recalculated: boolean;
}

export const RECALCULATED_NOTICE = 'Peers were reassigned because the manager was one of them.';

/**
 * Searches manager candidates and saves the choice; the backend returns the whole review again.
 * Saves run one after another, so an older answer never overwrites a newer choice, and only
 * the row being saved is disabled.
 */
export const useManagerAssignment = (
  api: FairviewApi,
  reviewId: string,
  applyReview: (review: ReviewDetailView) => void,
): ManagerAssignment => {
  const [defaultOptions, setDefaultOptions] = useState<readonly ManagerOptionView[]>([]);
  const [pending, setPending] = useState<ReadonlyMap<string, string | null>>(new Map());
  const [error, setError] = useState<string | undefined>();
  const [recalculated, setRecalculated] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const searchUsers = useCallback(
    async (query: string): Promise<readonly ManagerOptionView[]> => {
      const result = await api.searchUsers({ query });
      return result.ok
        ? result.value.users.map((user) => ({ label: user.displayName, value: user.accountId }))
        : [];
    },
    [api],
  );

  useEffect(() => {
    let active = true;
    // A blank query returns the first people of the site; on failure, typing still searches.
    void searchUsers('')
      .then((options) => {
        if (active) setDefaultOptions(options);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [searchUsers]);

  const save = useCallback(
    async (personKey: string, managerAccountId: string | null): Promise<void> => {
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
        setPending((current) => {
          const next = new Map(current);
          next.delete(personKey);
          return next;
        });
      }
    },
    [api, reviewId, applyReview],
  );

  const setManager = useCallback(
    (personKey: string, option: ManagerOptionView | null): void => {
      setError(undefined);
      setRecalculated(false);
      setPending((current) => new Map(current).set(personKey, option ? option.label : null));
      queue.current = queue.current.then(() => save(personKey, option ? option.value : null));
    },
    [save],
  );

  const pendingName = useCallback((personKey: string) => pending.get(personKey), [pending]);
  const isSaving = useCallback((personKey: string) => pending.has(personKey), [pending]);

  return { defaultOptions, searchUsers, setManager, pendingName, isSaving, error, recalculated };
};
