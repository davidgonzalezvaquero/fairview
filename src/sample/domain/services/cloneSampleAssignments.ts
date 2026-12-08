import type { IdProvider, RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import type { Assignment, PeerLabel } from '../../../shared/types';

const LABELS: readonly PeerLabel[] = ['A', 'B', 'C'];

/** New ids and review; PEER labels are drawn again per reviewee, SELF rows stay as they are. */
const cloneFor = (
  assigned: readonly Assignment[],
  reviewId: string,
  status: Assignment['status'],
  ids: IdProvider,
  random: RandomSource,
): readonly Assignment[] => {
  const byReviewee = new Map<string, Assignment[]>();
  for (const assignment of assigned) {
    if (assignment.type !== 'PEER') continue;
    const group = byReviewee.get(assignment.revieweeId) ?? [];
    group.push(assignment);
    byReviewee.set(assignment.revieweeId, group);
  }
  const labelOf = new Map<string, PeerLabel>();
  for (const group of byReviewee.values()) {
    shuffleItems(group, random).forEach((assignment, index) => {
      labelOf.set(assignment.id, LABELS[index] ?? 'C');
    });
  }
  return assigned.map((assignment) => {
    const label = labelOf.get(assignment.id);
    return {
      ...assignment,
      ...(label ? { peerLabel: label } : {}),
      id: ids.newId(),
      reviewId,
      status,
    };
  });
};

/**
 * From the output of one `assignPeers` call builds the assignments of every review of the set:
 * the Closed ones all SUBMITTED, the Open one all NOT_STARTED. Same pairs and reasons, so
 * signals are read once and there are not different pairings.
 *
 * D-03: the labels A, B and C are drawn again for every review and every reviewed person. If
 * they were copied, `Peer A` would be the same account in all of them and HR could follow it.
 */
export const cloneSampleAssignments = (
  assigned: readonly Assignment[],
  reviewIds: { readonly closed: readonly string[]; readonly open: string },
  ids: IdProvider,
  random: RandomSource,
): {
  readonly closed: readonly (readonly Assignment[])[];
  readonly open: readonly Assignment[];
} => ({
  closed: reviewIds.closed.map((reviewId) =>
    cloneFor(assigned, reviewId, 'SUBMITTED', ids, random),
  ),
  open: cloneFor(assigned, reviewIds.open, 'NOT_STARTED', ids, random),
});
