import type { ClosedReviewNoticeView, MyReviewCardView } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';
import { logClientError } from '../../../utils/logClientError';

export interface MyAssignmentsState {
  readonly reviews: readonly MyReviewCardView[];
  /** Reviews that closed with evaluations left; each is shown once, on the first visit after. */
  readonly closedNotices: readonly ClosedReviewNoticeView[];
  readonly error?: string;
  readonly isLoading: boolean;
}

const LOAD_ERROR = 'Unable to load your reviews';
const LOADING: MyAssignmentsState = { reviews: [], closedNotices: [], isLoading: true };

/** Loads the reviewer's pending tasks and dismisses the closed-review notices once shown. */
export const useMyAssignments = (api: AssessmentApi): MyAssignmentsState => {
  const [state, setState] = useState<MyAssignmentsState>(LOADING);

  useEffect(() => {
    let active = true;
    setState(LOADING);
    api
      .getMyAssignments()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setState({ ...LOADING, error: result.error.message, isLoading: false });
          return;
        }
        const closedNotices = result.value.closedNotices ?? [];
        setState({ reviews: result.value.reviews, closedNotices, isLoading: false });
        // Seen now: the notice stays on this screen but will not come back on the next visit.
        for (const notice of closedNotices) {
          api
            .dismissClosedNotice({ reviewId: notice.reviewId })
            .then((dismissed) => {
              if (!dismissed.ok) console.error('Closed notice not saved', dismissed.error.code);
            })
            .catch((error: unknown) => logClientError('Closed notice not saved', error));
        }
      })
      .catch(() => {
        if (active) setState({ ...LOADING, error: LOAD_ERROR, isLoading: false });
      });
    return () => {
      active = false;
    };
  }, [api]);

  return state;
};
