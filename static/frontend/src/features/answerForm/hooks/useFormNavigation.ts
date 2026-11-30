import type { AssessmentFormView } from '@shared/types';
import { useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';
import { useSubmitConfirmation, type SubmitConfirmationState } from './useSubmitConfirmation';

export interface FormNavigation {
  readonly index: number;
  readonly isBusy: boolean;
  readonly previous: () => void;
  readonly next: () => void;
  readonly save: () => void;
  /** Opens the confirmation; nothing is sent until it is accepted. */
  readonly submit: () => void;
  readonly confirmation: SubmitConfirmationState;
  readonly leave: () => void;
}

export interface FormNavigationOptions {
  readonly api: AssessmentApi;
  readonly assessment: AssessmentFormView;
  readonly flush: () => Promise<string | undefined>;
  readonly onBack: () => void;
}

/** Every action first saves what is pending and only continues if the save worked. */
export const useFormNavigation = ({
  api,
  assessment,
  flush,
  onBack,
}: FormNavigationOptions): FormNavigation => {
  const [index, setIndex] = useState(assessment.resumeIndex);
  const [isBusy, setIsBusy] = useState(false);
  const lastIndex = assessment.questions.length - 1;
  const confirmation = useSubmitConfirmation({
    api,
    assignmentId: assessment.assignmentId,
    flush,
    onSubmitted: onBack,
  });

  const afterSave = async (action: () => void | Promise<void>): Promise<void> => {
    setIsBusy(true);
    if ((await flush()) === undefined) await action();
    setIsBusy(false);
  };

  return {
    index,
    isBusy: isBusy || confirmation.isSubmitting,
    previous: () => void afterSave(() => setIndex((current) => Math.max(0, current - 1))),
    next: () => void afterSave(() => setIndex((current) => Math.min(lastIndex, current + 1))),
    save: () => void afterSave(() => undefined),
    submit: confirmation.open,
    confirmation,
    leave: () => void afterSave(onBack),
  };
};
