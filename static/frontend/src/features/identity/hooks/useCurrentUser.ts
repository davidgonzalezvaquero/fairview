import { useCallback, useEffect, useState } from 'react';
import type { CurrentUserView } from '@shared/types';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { logClientError } from '../../../utils/logClientError';

/** Waits before each new attempt while the backend answers NOT_READY (about 30 s in all). */
const RETRY_DELAYS_MS = [2000, 4000, 8000, 8000, 8000] as const;

export const NOT_READY_MESSAGE = 'Fairview is taking longer than usual to get ready.';

/** Shown when the backend answers `JIRA_UNAVAILABLE`; the text comes from the backend. */
export const JIRA_UNAVAILABLE_TITLE = "Fairview can't reach Jira";

export interface CurrentUserState {
  readonly user?: CurrentUserView;
  readonly error?: string;
  /** Jira did not answer for this user, e.g. the app is not installed in Jira on the site. */
  readonly isJiraUnavailable?: boolean;
  readonly isLoading: boolean;
  /** The database is still being set up after an install or upgrade: retrying. */
  readonly isPreparing: boolean;
  /** Starts again after the retries ran out. */
  readonly retry: () => void;
}

type LoadState = Omit<CurrentUserState, 'retry'>;

const LOADING: LoadState = { isLoading: true, isPreparing: false };

/**
 * Loads the current user and the menu the backend allows. While the database is still being set
 * up (`NOT_READY`) it retries with growing waits instead of showing an error right away.
 */
export const useCurrentUser = (api: FairviewApi): CurrentUserState => {
  const [state, setState] = useState<LoadState>(LOADING);
  const [round, setRound] = useState(0);
  const retry = useCallback(() => setRound((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setState(LOADING);

    const attempt = (index: number): void => {
      api
        .getCurrentUser()
        .then((result) => {
          if (!active) return;
          if (result.ok) {
            setState({ user: result.value, isLoading: false, isPreparing: false });
            return;
          }
          if (result.error.code !== 'NOT_READY') {
            setState({
              error: result.error.message,
              isJiraUnavailable: result.error.code === 'JIRA_UNAVAILABLE',
              isLoading: false,
              isPreparing: false,
            });
            return;
          }
          const delay = RETRY_DELAYS_MS[index];
          if (delay === undefined) {
            setState({ error: NOT_READY_MESSAGE, isLoading: false, isPreparing: false });
            return;
          }
          setState({ isLoading: true, isPreparing: true });
          timer = setTimeout(() => attempt(index + 1), delay);
        })
        .catch((error: unknown) => {
          if (!active) return;
          setState({
            error: 'Unable to load the current user',
            isLoading: false,
            isPreparing: false,
          });
          logClientError('useCurrentUser failed', error);
        });
    };

    attempt(0);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [api, round]);

  return { ...state, retry };
};
