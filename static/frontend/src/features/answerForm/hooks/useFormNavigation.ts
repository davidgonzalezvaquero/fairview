import type { AssessmentFormView } from '@shared/types';
import { useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';

export interface FormNavigation {
  readonly index: number;
  readonly isBusy: boolean;
  readonly submitError?: string;
  readonly previous: () => void;
  readonly next: () => void;
  readonly save: () => void;
  readonly submit: () => void;
  readonly leave: () => void;
}

export interface FormNavigationOptions {
  readonly api: AssessmentApi;
  readonly assessment: AssessmentFormView;
  readonly flush: () => Promise<string | undefined>;
  readonly onBack: () => void;
}

const SUBMIT_ERROR = 'Unable to submit the review';

/** Every action first saves what is pending and only continues if the save worked. */
export const useFormNavigation = ({
  api,
  assessment,
  flush,
  onBack,
}: FormNavigationOptions): FormNavigation => {
  const [index, setIndex] = useState(assessment.resumeIndex);
  const [isBusy, setIsBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const lastIndex = assessment.questions.length - 1;

  const afterSave = async (action: () => void | Promise<void>): Promise<void> => {
    setIsBusy(true);
    setSubmitError(undefined);
    if ((await flush()) === undefined) await action();
    setIsBusy(false);
  };

  const submitAssignment = async (): Promise<void> => {
    try {
      const result = await api.submitAssignment({ assignmentId: assessment.assignmentId });
      if (result.ok) onBack();
      else setSubmitError(result.error.message);
    } catch {
      setSubmitError(SUBMIT_ERROR);
    }
  };

  return {
    index,
    isBusy,
    submitError,
    previous: () => void afterSave(() => setIndex((current) => Math.max(0, current - 1))),
    next: () => void afterSave(() => setIndex((current) => Math.min(lastIndex, current + 1))),
    save: () => void afterSave(() => undefined),
    submit: () => void afterSave(submitAssignment),
    leave: () => void afterSave(onBack),
  };
};
