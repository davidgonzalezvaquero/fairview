import { useCallback, useEffect, useState } from 'react';
import type { SettingsApi } from '../../../ports/SettingsApi';

export interface SettingsState {
  readonly hrGroup?: string;
  readonly error?: string;
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly isSaved: boolean;
  readonly save: (group: string) => void;
}

export const useSettings = (api: SettingsApi): SettingsState => {
  const [hrGroup, setHrGroup] = useState<string>();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getSettings()
      .then((result) => {
        if (!active) return;
        if (result.ok) setHrGroup(result.value.hrGroup);
        else setError(result.error.message);
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        console.error('useSettings failed', cause);
        setError('Unable to load the settings');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  const save = useCallback(
    (group: string): void => {
      setIsSaving(true);
      setIsSaved(false);
      setError(undefined);
      api
        .setHrGroup({ group })
        .then((result) => {
          if (result.ok) {
            setHrGroup(result.value.hrGroup);
            setIsSaved(true);
          } else {
            setError(result.error.message);
          }
        })
        .catch((cause: unknown) => {
          console.error('save settings failed', cause);
          setError('Unable to save the HR group');
        })
        .finally(() => setIsSaving(false));
    },
    [api],
  );

  return { hrGroup, error, isLoading, isSaving, isSaved, save };
};
