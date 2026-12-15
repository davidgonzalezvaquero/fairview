import type { AssignmentRepository } from '../../assignment/domain/ports';
import type { Assignment } from '../../shared/types';
import type {
  ParticipantRepository,
  UserProfile,
  UserProfileReader,
} from '../../participant/domain/ports';
import type { AssignedPeerView, ReviewParticipantView } from '../domain/entities';
import type { ReviewPeopleRepository } from '../domain/ports';

export interface ReviewPeopleDependencies {
  readonly participants: ParticipantRepository;
  readonly assignments: AssignmentRepository;
  readonly profiles: UserProfileReader;
}

/** Never falls back to the accountId: a missing name is an error, not a label. */
const requireName = (profiles: ReadonlyMap<string, UserProfile>, accountId: string): string => {
  const name = profiles.get(accountId)?.displayName;
  if (!name) throw new Error('A participant has no visible name');
  return name;
};

const toPeerView = (
  peer: Assignment,
  names: ReadonlyMap<string, UserProfile>,
): AssignedPeerView => ({
  assignmentId: peer.id,
  reviewerAccountId: peer.reviewerId,
  displayName: requireName(names, peer.reviewerId),
  reason: peer.reason,
  status: peer.status,
});

export const createReviewPeopleRepository = (
  dependencies: ReviewPeopleDependencies,
): ReviewPeopleRepository => {
  return {
    async listPeople(reviewId: string): Promise<readonly ReviewParticipantView[]> {
      const [participants, peers, selfStatuses] = await Promise.all([
        dependencies.participants.listParticipants(reviewId),
        dependencies.assignments.listActivePeers(reviewId),
        dependencies.assignments.listSelfStatuses(reviewId),
      ]);
      // One bulk lookup for participants, managers and, in Draft, the peers' names.
      const profiles = await dependencies.profiles.listProfiles([
        ...participants.map((participant) => participant.accountId),
        ...participants.flatMap((participant) =>
          participant.managerAccountId ? [participant.managerAccountId] : [],
        ),
        ...peers.map((peer) => peer.reviewerId),
      ]);

      return participants.map((participant) => ({
        accountId: participant.accountId,
        displayName: requireName(profiles, participant.accountId),
        avatarUrl: profiles.get(participant.accountId)?.avatarUrl,
        teamId: participant.teamId,
        managerAccountId: participant.managerAccountId,
        // A manager without a visible name is shown as none, not as an error.
        managerDisplayName: participant.managerAccountId
          ? profiles.get(participant.managerAccountId)?.displayName
          : undefined,
        peers: peers
          .filter((peer) => peer.revieweeId === participant.accountId)
          .map((peer) => toPeerView(peer, profiles)),
        selfReviewStatus: selfStatuses.get(participant.accountId) ?? 'NOT_STARTED',
      }));
    },

    async getPeerReviewId(assignmentId: string): Promise<string | null> {
      const assignment = await dependencies.assignments.findAssignment(assignmentId);
      if (!assignment || assignment.type !== 'PEER' || assignment.removedAt) {
        return null;
      }
      return assignment.reviewId;
    },

    async removePeer(assignmentId: string): Promise<void> {
      await dependencies.assignments.removePeer(assignmentId);
    },
  };
};
