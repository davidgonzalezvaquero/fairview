import type { AssignmentRepository } from '../../assignment/domain/ports';
import type { Assignment } from '../../shared/types';
import type { ParticipantRepository, TeamDirectoryGateway } from '../../participant/domain/ports';
import type { AssignedPeerView, ReviewParticipantView } from '../domain/entities';
import type { ReviewPeopleRepository } from '../domain/ports';
import { peerDisplayName } from '../domain/services/peerDisplayName';

export interface ReviewPeopleDependencies {
  readonly participants: ParticipantRepository;
  readonly assignments: AssignmentRepository;
  readonly directory: TeamDirectoryGateway;
}

const toPeerView = (peer: Assignment): AssignedPeerView => ({
  assignmentId: peer.id,
  reviewerAccountId: peer.reviewerId,
  displayName: peerDisplayName(peer),
  reason: peer.reason,
});

/** Never falls back to the accountId: a missing name is an error, not a label. */
const requireName = (names: ReadonlyMap<string, string>, accountId: string): string => {
  const name = names.get(accountId);
  if (!name) throw new Error('A participant has no visible name');
  return name;
};

export const createReviewPeopleRepository = (
  dependencies: ReviewPeopleDependencies,
): ReviewPeopleRepository => {
  const loadNames = async (reviewId: string): Promise<Map<string, string>> => {
    const participants = await dependencies.participants.listParticipants(reviewId);
    const members = await dependencies.directory.listTeamMembers(
      Array.from(new Set(participants.map((participant) => participant.teamId))),
    );
    return new Map(members.map((member) => [member.accountId, member.displayName]));
  };

  return {
    async countPeople(reviewId: string): Promise<number> {
      const participants = await dependencies.participants.listParticipants(reviewId);
      return participants.length;
    },

    async listPeople(reviewId: string): Promise<readonly ReviewParticipantView[]> {
      const [participants, peers, names] = await Promise.all([
        dependencies.participants.listParticipants(reviewId),
        dependencies.assignments.listActivePeers(reviewId),
        loadNames(reviewId),
      ]);
      const managerEntries = await dependencies.directory.listManagers(
        participants.flatMap((participant) =>
          participant.managerAccountId ? [participant.managerAccountId] : [],
        ),
      );
      const managers = new Map(
        managerEntries.flatMap((entry) =>
          entry.managerDisplayName ? [[entry.accountId, entry.managerDisplayName] as const] : [],
        ),
      );

      return participants.map((participant) => ({
        accountId: participant.accountId,
        displayName: requireName(names, participant.accountId),
        teamId: participant.teamId,
        managerAccountId: participant.managerAccountId,
        managerDisplayName: participant.managerAccountId
          ? managers.get(participant.managerAccountId)
          : undefined,
        peers: peers.filter((peer) => peer.revieweeId === participant.accountId).map(toPeerView),
      }));
    },

    async listPeerAssignments(reviewId: string): Promise<readonly AssignedPeerView[]> {
      const peers = await dependencies.assignments.listActivePeers(reviewId);
      return peers.map(toPeerView);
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
