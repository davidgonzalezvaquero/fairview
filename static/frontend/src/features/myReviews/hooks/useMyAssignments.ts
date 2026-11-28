import type { MyReviewCardView } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';

export interface MyAssignmentsState {
  readonly reviews: readonly MyReviewCardView[];
  readonly error?: string;
  readonly isLoading: boolean;
}

const LOAD_ERROR = 'Unable to load your reviews';

export const useMyAssignments = (api: AssessmentApi): MyAssignmentsState => {
  const [state, setState] = useState<MyAssignmentsState>({ reviews: [], isLoading: true });

  useEffect(() => {
    let active = true;
    setState({ reviews: [], isLoading: true });
    api
      .getMyAssignments()
      .then((result) => {
        if (!active) return;
        setState(
          result.ok
            ? { reviews: result.value.reviews, isLoading: false }
            : { reviews: [], error: result.error.message, isLoading: false },
        );
      })
      .catch(() => {
        if (active) setState({ reviews: [], error: LOAD_ERROR, isLoading: false });
      });
    return () => {
      active = false;
    };
  }, [api]);

  return state;
};
