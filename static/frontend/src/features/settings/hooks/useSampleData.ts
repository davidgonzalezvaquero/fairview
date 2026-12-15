import { useCallback, useEffect, useState } from 'react';
import type { SampleDataStatusResponse } from '@shared/types';
import type { SampleDataApi } from '../../../ports/SampleDataApi';
import { logClientError } from '../../../utils/logClientError';

export interface SampleDataState {
  readonly status?: SampleDataStatusResponse;
  readonly isLoading: boolean;
  readonly loadError?: string;
  readonly isAdding: boolean;
  readonly isRemoving: boolean;
  readonly message?: { readonly kind: 'success' | 'error'; readonly text: string };
  readonly add: (teamIds: readonly string[]) => void;
  readonly remove: () => void;
}

const ADD_ERROR = "Sample data couldn't be added. Nothing was saved. Try again.";
const REMOVE_ERROR = "Sample data couldn't be removed. Try again.";

export const useSampleData = (api: SampleDataApi): SampleDataState => {
  const [status, setStatus] = useState<SampleDataStatusResponse>();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [message, setMessage] = useState<SampleDataState['message']>();

  const reload = useCallback(async (): Promise<void> => {
    try {
      const result = await api.getSampleDataStatus({});
      if (result.ok) setStatus(result.value);
      else setLoadError(result.error.message);
    } catch (cause: unknown) {
      logClientError('getSampleDataStatus failed', cause);
      setLoadError('Unable to load the sample data');
    }
  }, [api]);

  useEffect(() => {
    let active = true;
    void reload().finally(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reload]);

  const add = useCallback(
    (teamIds: readonly string[]): void => {
      setIsAdding(true);
      setMessage(undefined);
      api
        .addSampleData({ teamIds })
        .then((result) => {
          if (result.ok) {
            const { reviewsCreated, peopleCount, teamsLeftOut } = result.value;
            const leftOut =
              teamsLeftOut.length > 0
                ? ` Left out because fewer than 3 of their people are not already in another chosen team: ${teamsLeftOut.join(', ')}.`
                : '';
            setMessage({
              kind: 'success',
              text: `Sample data added: ${reviewsCreated} reviews with ${peopleCount} people.${leftOut} Find them in Performance reviews and Pending reviews. Summaries are generated in the background and can take a few minutes.`,
            });
            // No status reload: right after Add the Teamwork Graph may throttle the team read.
            setStatus((current) =>
              current
                ? { ...current, sampleReviewCount: current.sampleReviewCount + reviewsCreated }
                : current,
            );
          } else {
            setMessage({
              kind: 'error',
              text: result.error.code === 'VALIDATION_ERROR' ? result.error.message : ADD_ERROR,
            });
          }
        })
        .catch((cause: unknown) => {
          logClientError('addSampleData failed', cause);
          setMessage({ kind: 'error', text: ADD_ERROR });
        })
        .finally(() => setIsAdding(false));
    },
    [api],
  );

  const remove = useCallback((): void => {
    setIsRemoving(true);
    setMessage(undefined);
    api
      .removeSampleData({})
      .then((result) => {
        if (result.ok) {
          setMessage({ kind: 'success', text: 'Sample data removed.' });
          setStatus((current) => (current ? { ...current, sampleReviewCount: 0 } : current));
        } else {
          setMessage({ kind: 'error', text: REMOVE_ERROR });
        }
      })
      .catch((cause: unknown) => {
        logClientError('removeSampleData failed', cause);
        setMessage({ kind: 'error', text: REMOVE_ERROR });
      })
      .finally(() => setIsRemoving(false));
  }, [api]);

  return { status, isLoading, loadError, isAdding, isRemoving, message, add, remove };
};
