import type { Evidence, EvidenceView, Rating } from '../../../evidence/domain/entities';
import { toEvidenceView } from '../../../evidence/domain/services/toEvidenceView';
import type { Answer, Assignment, PeerLabel } from '../../../shared/types';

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
          readonly evidence: readonly EvidenceView[];
        }[];
      }[];
    };

const REQUIRED_PEERS = 3;

/**
 * Peer answers of one reviewee in one review, identified only by their label (D-03).
 * Hidden unless the 3 peer assignments are submitted. The output is built field by
 * field: no accountId, assignment id or answer id leaves this function.
 */
export const anonymizePeerAnswers = (input: {
  readonly assignments: readonly Assignment[];
  readonly answers: readonly Answer[];
  readonly evidence: readonly Evidence[];
}): AnonymizedPeerAnswers => {
  const peers = input.assignments.filter(
    (assignment) => assignment.type === 'PEER' && !assignment.removedAt,
  );
  const submitted = peers.flatMap((assignment) =>
    assignment.status === 'SUBMITTED' && assignment.peerLabel
      ? [{ id: assignment.id, label: assignment.peerLabel }]
      : [],
  );
  // Mixed reviews or reviewees would not be 3 answers about the same person.
  const subjects = new Set(peers.map((peer) => `${peer.reviewId}/${peer.revieweeId}`));
  if (
    peers.length !== REQUIRED_PEERS ||
    new Set(submitted.map(({ label }) => label)).size !== REQUIRED_PEERS ||
    subjects.size !== 1
  ) {
    return { hidden: true };
  }

  return {
    hidden: false,
    peers: submitted
      .sort((left, right) => left.label.localeCompare(right.label))
      .map(({ id, label }) => ({
        label,
        answers: input.answers
          .filter((answer) => answer.assignmentId === id)
          .sort((left, right) => left.questionId.localeCompare(right.questionId))
          .map((answer) => ({
            questionId: answer.questionId,
            rating: answer.rating,
            comment: answer.comment,
            evidence: input.evidence
              .filter((item) => item.answerId === answer.id)
              .map(toEvidenceView),
          })),
      })),
  };
};
