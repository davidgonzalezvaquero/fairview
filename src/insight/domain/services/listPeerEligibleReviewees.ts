import type { Assignment } from '../entities';

const REQUIRED_PEERS = 3;

/**
 * accountIds whose peer data may be used: 3 non-removed PEER assignments, the 3 submitted,
 * with 3 different labels. Backend only (D-03).
 */
export const listPeerEligibleReviewees = (
  assignments: readonly Assignment[],
): ReadonlySet<string> => {
  const peersByReviewee = new Map<string, Assignment[]>();
  for (const assignment of assignments) {
    if (assignment.type !== 'PEER' || assignment.removedAt) continue;
    peersByReviewee.set(assignment.revieweeId, [
      ...(peersByReviewee.get(assignment.revieweeId) ?? []),
      assignment,
    ]);
  }
  return new Set(
    [...peersByReviewee].flatMap(([revieweeId, peers]) => {
      const labels = new Set(
        peers.flatMap((peer) =>
          peer.status === 'SUBMITTED' && peer.peerLabel ? [peer.peerLabel] : [],
        ),
      );
      return peers.length === REQUIRED_PEERS && labels.size === REQUIRED_PEERS ? [revieweeId] : [];
    }),
  );
};
