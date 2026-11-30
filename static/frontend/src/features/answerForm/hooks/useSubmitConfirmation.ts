import { useRef, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';

export interface SubmitConfirmationState {
  readonly isOpen: boolean;
  readonly isSubmitting: boolean;
  readonly error?: string;
  readonly open: () => void;
  readonly cancel: () => void;
  readonly confirm: () => Promise<void>;
}

export interface SubmitConfirmationOptions {
  readonly api: AssessmentApi;
  readonly assignmentId: string;
  readonly flush: () => Promise<string | undefined>;
  readonly onSubmitted: () => void;
}

const SUBMIT_ERROR = 'Unable to submit the review';

export const useSubmitConfirmation = ({
  api,
  assignmentId,
  flush,
  onSubmitted,
}: SubmitConfirmationOptions): SubmitConfirmationState => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  // A ref, not state: a second click must be ignored even before the next render.
  const isPending = useRef(false);

  const open = (): void => {
    setError(undefined);
    setIsOpen(true);
  };

  // The request cannot be aborted, so the dialog stays until it answers.
  const cancel = (): void => {
    if (!isPending.current) setIsOpen(false);
  };

  /** True once submitted. A failed save is reported by the form, so the dialog closes. */
  const send = async (): Promise<boolean> => {
    if ((await flush()) !== undefined) {
      setIsOpen(false);
      return false;
    }
    try {
      const result = await api.submitAssignment({ assignmentId });
      if (!result.ok) setError(result.error.message);
      return result.ok;
    } catch {
      setError(SUBMIT_ERROR);
      return false;
    }
  };

  const confirm = async (): Promise<void> => {
    if (isPending.current) return;
    isPending.current = true;
    setIsSubmitting(true);
    setError(undefined);
    // Once submitted it stays pending: the form is left right away.
    if (await send()) return onSubmitted();
    isPending.current = false;
    setIsSubmitting(false);
  };

  return { isOpen, isSubmitting, error, open, cancel, confirm };
};
