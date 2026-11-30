import type { Result } from '@shared/types';
import { useEffect, useState } from 'react';

export interface RemoteResult<T> {
  /** Last successful value. May belong to the previous request while `isLoading`. */
  readonly data?: T;
  readonly error?: string;
  readonly isLoading: boolean;
}

interface State<T> {
  readonly source?: () => Promise<Result<T>>;
  readonly data?: T;
  readonly error?: string;
}

/** Runs `load` again whenever its identity changes; late answers are ignored. */
export const useRemoteResult = <T>(
  load: () => Promise<Result<T>>,
  failure: string,
): RemoteResult<T> => {
  const [state, setState] = useState<State<T>>({});

  useEffect(() => {
    let active = true;
    const fail = (error: string): void => {
      if (active) setState((current) => ({ source: load, data: current.data, error }));
    };
    load()
      .then((result) => {
        if (!result.ok) fail(result.error.message);
        else if (active) setState({ source: load, data: result.value });
      })
      .catch(() => fail(failure));
    return () => {
      active = false;
    };
  }, [load, failure]);

  const isLoading = state.source !== load;
  return { data: state.data, error: isLoading ? undefined : state.error, isLoading };
};
