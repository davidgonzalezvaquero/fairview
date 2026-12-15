import type { AssessmentFormView } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';

export interface AssessmentState {
  readonly assessment?: AssessmentFormView;
  readonly error?: string;
  readonly isLoading: boolean;
}

const LOAD_ERROR = 'Unable to load the review';

/** Loads one assessment form; ignores answers that arrive after the assignment changed. */
export const useAssessment = (api: AssessmentApi, assignmentId: string): AssessmentState => {
  const [state, setState] = useState<AssessmentState>({ isLoading: true });

  useEffect(() => {
    let active = true;
    setState({ isLoading: true });
    api
      .getAssessment({ assignmentId })
      .then((result) => {
        if (!active) return;
        setState(
          result.ok
            ? { assessment: result.value, isLoading: false }
            : { error: result.error.message, isLoading: false },
        );
      })
      .catch(() => {
        if (active) setState({ error: LOAD_ERROR, isLoading: false });
      });
    return () => {
      active = false;
    };
  }, [api, assignmentId]);

  return state;
};
