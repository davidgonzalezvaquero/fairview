import type { PeerLabel, Rating } from '../../../shared/types';
import type { Assignment, InsightAnswer } from '../entities';
import { listPeerEligibleReviewees } from './listPeerEligibleReviewees';

export type AnonymizedPeerAnswers =
  | { readonly hidden: true }
  | {
      readonly hidden: false;
      readonly peers: readonly {
        readonly label: PeerLabel;
        readonly answers: readonly {
          readonly questionId: string;
          readonly rating: Rating;
          readonly comment?: string;
          /** Evidence items of peers are never sent, only whether there is any (D-03). */
          readonly hasEvidence: boolean;
        }[];
      }[];
    };

/**
 * Peer answers of one reviewee in one review, identified only by their label (D-03).
 * Hidden unless the 3 peer assignments are submitted. The output is built field by
 * field: no accountId, assignment id or answer id leaves this function.
 */
export const anonymizePeerAnswers = (input: {
  readonly assignments: readonly Assignment[];
  readonly answers: readonly InsightAnswer[];
}): AnonymizedPeerAnswers => {
  const peers = input.assignments.filter(
    (assignment) => assignment.type === 'PEER' && !assignment.removedAt,
  );
  // Mixed reviews or reviewees would not be 3 answers about the same person.
  const subjects = new Set(peers.map((peer) => `${peer.reviewId}/${peer.revieweeId}`));
  if (subjects.size !== 1 || listPeerEligibleReviewees(peers).size !== 1) {
    return { hidden: true };
  }

  return {
    hidden: false,
    peers: peers
      .flatMap(({ id, peerLabel }) => (peerLabel ? [{ id, label: peerLabel }] : []))
      .sort((left, right) => left.label.localeCompare(right.label))
      .map(({ id, label }) => ({
        label,
        answers: input.answers
          .filter((answer) => answer.assignmentId === id)
          .sort((left, right) => left.questionId.localeCompare(right.questionId))
          .map(({ questionId, rating, comment, hasEvidence }) => ({
            questionId,
            rating,
            comment,
            hasEvidence,
          })),
      })),
  };
};
