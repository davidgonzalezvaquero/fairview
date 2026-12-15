import { useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import type { ReviewFormState } from '../../../types/reviewWizard';

export interface SaveDraftReview {
  readonly error: string | undefined;
  readonly isSaving: boolean;
  readonly save: () => Promise<void>;
}

/** Sends the wizard form as a Draft; the backend validates every rule. */
export const useSaveDraftReview = (
  api: FairviewApi,
  form: ReviewFormState,
  onSaved: (id: string) => void,
): SaveDraftReview => {
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (): Promise<void> => {
    setError(undefined);
    setIsSaving(true);
    try {
      const result = await api.saveDraftReview({
        id: form.id,
        name: form.name,
        periodFrom: form.periodFrom,
        periodTo: form.periodTo,
        windowOpens: form.windowOpens,
        windowCloses: form.windowCloses,
        teamIds: form.teamIds,
        questions: form.questions,
      });
      setIsSaving(false);
      if (result.ok) {
        onSaved(result.value.id);
      } else {
        setError(result.error.message);
      }
    } catch {
      setIsSaving(false);
      setError('Unable to save the review');
    }
  };

  return { error, isSaving, save };
};
