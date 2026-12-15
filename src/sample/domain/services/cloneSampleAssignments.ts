import type { IdProvider, RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import type { Assignment, PeerLabel } from '../../../shared/types';
import {
  SAMPLE_COMPLETION_MAX_PERCENT,
  SAMPLE_COMPLETION_MIN_PERCENT,
  SAMPLE_MAX_PEER_GAP_PERCENT,
  SAMPLE_MAX_SELF_UNSUBMITTED_PERCENT,
} from '../sampleConstants';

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
 * A Closed review is never 100% answered: draws a completion rate and leaves that many Self
 * assignments (first, they are the most often skipped) and at most one peer per reviewee
 * NOT_STARTED. Without an answer, `buildSampleAnswers` writes nothing for them.
 */
const leaveSomeUnsubmitted = (
  assigned: readonly Assignment[],
  random: RandomSource,
): readonly Assignment[] => {
  const span = SAMPLE_COMPLETION_MAX_PERCENT - SAMPLE_COMPLETION_MIN_PERCENT + 1;
  const rate = SAMPLE_COMPLETION_MIN_PERCENT + random.nextInt(span);
  const budget = Math.round((assigned.length * (100 - rate)) / 100);

  const selfs = shuffleItems(
    assigned.filter((assignment) => assignment.type === 'SELF'),
    random,
  );
  const selfCount = Math.min(
    Math.ceil(budget * 0.6),
    Math.floor((selfs.length * SAMPLE_MAX_SELF_UNSUBMITTED_PERCENT) / 100),
  );
  const onePeerEach = new Map<string, Assignment>();
  for (const assignment of shuffleItems(
    assigned.filter((candidate) => candidate.type === 'PEER'),
    random,
  )) {
    if (!onePeerEach.has(assignment.revieweeId)) onePeerEach.set(assignment.revieweeId, assignment);
  }
  const peerCount = Math.min(
    budget - selfCount,
    Math.floor((onePeerEach.size * SAMPLE_MAX_PEER_GAP_PERCENT) / 100),
  );
  const left = new Set([
    ...selfs.slice(0, selfCount).map((assignment) => assignment.id),
    ...[...onePeerEach.values()]
      .slice(0, Math.max(peerCount, 0))
      .map((assignment) => assignment.id),
  ]);
  return assigned.map((assignment) =>
    left.has(assignment.id) ? { ...assignment, status: 'NOT_STARTED' as const } : assignment,
  );
};

/**
 * From the output of `assignPeers` (one per distinct set of participants, `assignSamplePeers`)
 * builds the assignments of every review of the set: the Closed ones mostly SUBMITTED (80 to 92%,
 * `leaveSomeUnsubmitted`), the Open one all NOT_STARTED. Each review receives the output of ITS participants, so a person who is not in
 * an old review is nobody's peer there. Same pairs and reasons within a set.
 *
 * D-03: the labels A, B and C are drawn again for every review and every reviewed person. If
 * they were copied, `Peer A` would be the same account in all of them and HR could follow it.
 */
export const cloneSampleAssignments = (
  assigned: {
    /** Index = period `k`, like `reviewIds.closed`. */
    readonly closed: readonly (readonly Assignment[])[];
    readonly open: readonly Assignment[];
  },
  reviewIds: { readonly closed: readonly string[]; readonly open: string },
  ids: IdProvider,
  random: RandomSource,
): {
  readonly closed: readonly (readonly Assignment[])[];
  readonly open: readonly Assignment[];
} => ({
  closed: reviewIds.closed.map((reviewId, k) =>
    leaveSomeUnsubmitted(
      cloneFor(assigned.closed[k] ?? [], reviewId, 'SUBMITTED', ids, random),
      random,
    ),
  ),
  open: cloneFor(assigned.open, reviewIds.open, 'NOT_STARTED', ids, random),
});
