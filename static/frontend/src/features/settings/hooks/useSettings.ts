import { useCallback, useEffect, useState } from 'react';
import type { HrAccessSettings } from '@shared/types';
import type { SettingsApi } from '../../../ports/SettingsApi';
import { logClientError } from '../../../utils/logClientError';

export interface SettingsState {
  readonly saved?: HrAccessSettings;
  readonly error?: string;
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly isSaved: boolean;
  readonly save: (settings: HrAccessSettings) => void;
}

export const useSettings = (api: SettingsApi): SettingsState => {
  const [saved, setSaved] = useState<HrAccessSettings>();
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
        if (result.ok) setSaved(result.value);
        else setError(result.error.message);
        setIsLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        logClientError('useSettings failed', cause);
        setError('Unable to load the settings');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  const save = useCallback(
    (settings: HrAccessSettings): void => {
      setIsSaving(true);
      setIsSaved(false);
      setError(undefined);
      api
        .setHrGroup({ hrGroups: settings.hrGroups, includeJiraAdmins: settings.includeJiraAdmins })
        .then((result) => {
          if (result.ok) {
            setSaved(result.value);
            setIsSaved(true);
          } else {
            setError(result.error.message);
          }
        })
        .catch((cause: unknown) => {
          logClientError('save settings failed', cause);
          setError('Unable to save the HR admin groups');
        })
        .finally(() => setIsSaving(false));
    },
    [api],
  );

  return { saved, error, isLoading, isSaving, isSaved, save };
};
