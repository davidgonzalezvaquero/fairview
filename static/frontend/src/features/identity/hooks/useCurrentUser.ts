import { useEffect, useState } from 'react';
import type { CurrentUserView } from '@shared/types';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface CurrentUserState {
  readonly user?: CurrentUserView;
  readonly error?: string;
  readonly isLoading: boolean;
}

export const useCurrentUser = (api: FairviewApi): CurrentUserState => {
  const [state, setState] = useState<CurrentUserState>({ isLoading: true });

  useEffect(() => {
    let active = true;
    setState({ isLoading: true });

    api.getCurrentUser()
      .then((result) => {
        if (!active) {
          return;
        }
        setState(
          result.ok
            ? { user: result.value, isLoading: false }
            : { error: result.error.message, isLoading: false },
        );
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setState({ error: 'Unable to load the current user', isLoading: false });
        console.error('useCurrentUser failed', error);
      });

    return () => {
      active = false;
    };
  }, [api]);

  return state;
};
