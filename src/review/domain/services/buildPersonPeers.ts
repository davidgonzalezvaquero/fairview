import type { ReviewPersonView, ReviewStatus } from '../../../shared/types';
import type { AssignedPeerView } from '../entities';

type PersonPeers = Pick<ReviewPersonView, 'peers' | 'peerReviews' | 'selfReviewSubmitted'>;

/**
 * What HR sees about one person's reviews (D-12). Draft: peer names and reasons,
 * ordered by name so the order says nothing about the Peer labels. Afterwards:
 * only whether the self-review and how many peer reviews were submitted.
 */
export const buildPersonPeers = (
  status: ReviewStatus,
  peers: readonly AssignedPeerView[],
  selfReviewSubmitted: boolean,
): PersonPeers => {
  if (status !== 'DRAFT') {
    return {
      peers: [],
      selfReviewSubmitted,
      peerReviews: {
        submitted: peers.filter((peer) => peer.status === 'SUBMITTED').length,
        expected: peers.length,
      },
    };
  }
  return {
    peers: [...peers]
      // Namesakes are ordered by random id, never by storage order, which follows the labels.
      .sort(
        (left, right) =>
          left.displayName.localeCompare(right.displayName, 'en') ||
          left.assignmentId.localeCompare(right.assignmentId),
      )
      .map(({ assignmentId, displayName, reason }) => ({
        assignmentId,
        displayName,
        ...(reason ? { reason } : {}),
      })),
  };
};
