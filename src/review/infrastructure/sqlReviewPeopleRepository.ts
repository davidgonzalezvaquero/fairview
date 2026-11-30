import type { AssignmentRepository } from '../../assignment/domain/ports';
import type { Assignment } from '../../shared/types';
import type {
  ParticipantRepository,
  TeamDirectoryGateway,
  UserNameReader,
} from '../../participant/domain/ports';
import type { AssignedPeerView, ReviewParticipantView } from '../domain/entities';
import type { ReviewPeopleRepository } from '../domain/ports';

export interface ReviewPeopleDependencies {
  readonly participants: ParticipantRepository;
  readonly assignments: AssignmentRepository;
  readonly directory: TeamDirectoryGateway;
  readonly names: UserNameReader;
}

/** Never falls back to the accountId: a missing name is an error, not a label. */
const requireName = (names: ReadonlyMap<string, string>, accountId: string): string => {
  const name = names.get(accountId);
  if (!name) throw new Error('A participant has no visible name');
  return name;
};

const toPeerView = (peer: Assignment, names: ReadonlyMap<string, string>): AssignedPeerView => ({
  assignmentId: peer.id,
  reviewerAccountId: peer.reviewerId,
  displayName: requireName(names, peer.reviewerId),
  reason: peer.reason,
  status: peer.status,
});

export const createReviewPeopleRepository = (
  dependencies: ReviewPeopleDependencies,
): ReviewPeopleRepository => {
  const loadNames = async (reviewId: string): Promise<ReadonlyMap<string, string>> => {
    const participants = await dependencies.participants.listParticipants(reviewId);
    return dependencies.names.listDisplayNames(
      participants.map((participant) => participant.accountId),
    );
  };

  return {
    async countPeople(reviewId: string): Promise<number> {
      const participants = await dependencies.participants.listParticipants(reviewId);
      return participants.length;
    },

    async listPeople(reviewId: string): Promise<readonly ReviewParticipantView[]> {
      const [participants, peers, names, selfSubmitted] = await Promise.all([
        dependencies.participants.listParticipants(reviewId),
        dependencies.assignments.listActivePeers(reviewId),
        loadNames(reviewId),
        dependencies.assignments.listSubmittedSelfRevieweeIds(reviewId),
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
        peers: peers
          .filter((peer) => peer.revieweeId === participant.accountId)
          .map((peer) => toPeerView(peer, names)),
        selfReviewSubmitted: selfSubmitted.includes(participant.accountId),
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
