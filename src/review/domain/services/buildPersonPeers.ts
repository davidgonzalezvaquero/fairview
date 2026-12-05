import type { AssignmentStatus, ReviewPersonView, ReviewStatus } from '../../../shared/types';
import type { AssignedPeerView } from '../entities';

type PersonPeers = Pick<
  ReviewPersonView,
  | 'peers'
  | 'peerCount'
  | 'hasFewPeers'
  | 'peerReviews'
  | 'selfReviewSubmitted'
  | 'selfReviewStatus'
  | 'isComplete'
>;

/** Peer results stay hidden below this many peers (same threshold as Insights). */
const MIN_PEERS = 3;

/**
 * What HR sees about one person's reviews (D-12). Draft: peer names and reasons,
 * ordered by name so the order says nothing about the Peer labels. Afterwards:
 * only whether the self-review and how many peer reviews were submitted. Below 3 peers the
 * peer progress is left out: `1 of 1` would tell HR, who saw the names in Draft, that this
 * peer has answered (D-03; user decision, 2026-12-05).
 */
export const buildPersonPeers = (
  status: ReviewStatus,
  peers: readonly AssignedPeerView[],
  selfReviewStatus: AssignmentStatus,
): PersonPeers => {
  if (status !== 'DRAFT') {
    const submitted = peers.filter((peer) => peer.status === 'SUBMITTED').length;
    const selfReviewSubmitted = selfReviewStatus === 'SUBMITTED';
    return {
      peers: [],
      peerCount: peers.length,
      hasFewPeers: peers.length < MIN_PEERS,
      selfReviewSubmitted,
      selfReviewStatus,
      ...(peers.length >= MIN_PEERS ? { peerReviews: { submitted, expected: peers.length } } : {}),
      isComplete: selfReviewSubmitted && peers.length >= MIN_PEERS && submitted === peers.length,
    };
  }
  return {
    peerCount: peers.length,
    hasFewPeers: peers.length < MIN_PEERS,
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
