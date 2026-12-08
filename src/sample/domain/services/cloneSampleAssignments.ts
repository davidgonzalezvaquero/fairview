import type { IdProvider } from '../../../assignment/domain/ports';
import type { Assignment } from '../../../shared/types';

/**
 * From the output of one `assignPeers` call (made with the Closed review id) builds both
 * sets: the Closed one all SUBMITTED, the Open one all NOT_STARTED with new ids. Same pairs,
 * labels and reasons, so signals are read once and there are not two different pairings.
 */
export const cloneSampleAssignments = (
  assigned: readonly Assignment[],
  openReviewId: string,
  ids: IdProvider,
): { readonly closed: readonly Assignment[]; readonly open: readonly Assignment[] } => ({
  closed: assigned.map((assignment) => ({ ...assignment, status: 'SUBMITTED' })),
  open: assigned.map((assignment) => ({
    ...assignment,
    id: ids.newId(),
    reviewId: openReviewId,
    status: 'NOT_STARTED',
  })),
});
