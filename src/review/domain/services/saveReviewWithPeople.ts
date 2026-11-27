import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  AssignmentRepository,
  IdProvider as AssignmentIdProvider,
  TeamworkGraphGateway,
} from '../../../assignment/domain/ports';
import type {
  ParticipantRepository,
  TeamDirectoryGateway,
} from '../../../participant/domain/ports';
import type { Participant, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { IdProvider, ReviewRepository, SaveDraftReviewInput } from '../ports';
import { saveDraftReview } from './saveDraftReview';

export interface SaveReviewDependencies {
  readonly reviews: ReviewRepository;
  readonly ids: IdProvider & AssignmentIdProvider;
  readonly participants: ParticipantRepository;
  readonly directory: TeamDirectoryGateway;
  readonly assignments: AssignmentRepository;
  readonly collaborators: TeamworkGraphGateway;
}

export interface SaveReviewOutcome {
  readonly reviewId: string;
  readonly recalculated: boolean;
}

/** Orchestrates the Draft write, Jira Team members, managers and peer assignment. */
export const saveReviewWithPeople = async (
  input: SaveDraftReviewInput,
  dependencies: SaveReviewDependencies,
): Promise<Result<SaveReviewOutcome>> => {
  const availableTeams = await dependencies.directory.listTeamsForUser(input.actorAccountId);
  const selectedTeamIds = new Set(input.teamIds);
  const selectedTeams = availableTeams.filter((team) => selectedTeamIds.has(team.id));
  if (selectedTeams.length !== selectedTeamIds.size) {
    return err('VALIDATION_ERROR', 'One or more selected teams are not available');
  }

  const members = await dependencies.directory.listTeamMembers([...selectedTeamIds]);
  const uniqueMembers = new Map(members.map((member) => [member.accountId, member]));
  if (uniqueMembers.size === 0) {
    return err('VALIDATION_ERROR', 'Selected teams have no members');
  }

  const saved = await saveDraftReview(input, {
    repository: dependencies.reviews,
    ids: dependencies.ids,
  });
  if (!saved.ok) return saved;

  const { review, recalculateAssignments } = saved.value;
  const managers = await dependencies.directory.listManagers([...uniqueMembers.keys()]);
  const managerById = new Map(managers.map((entry) => [entry.accountId, entry.managerAccountId]));
  const participants: readonly Participant[] = [...uniqueMembers.values()].map((member) => ({
    reviewId: review.id,
    accountId: member.accountId,
    teamId: member.teamId,
    managerAccountId: managerById.get(member.accountId),
  }));
  await dependencies.participants.replaceParticipants(review.id, participants);

  if (recalculateAssignments) {
    const assignments = await assignPeers(
      {
        reviewId: review.id,
        periodFrom: review.periodFrom,
        periodTo: review.periodTo,
        participants,
      },
      { collaborators: dependencies.collaborators, ids: dependencies.ids },
    );
    await dependencies.assignments.replaceAssignments(review.id, assignments);
  }

  return ok({ reviewId: review.id, recalculated: recalculateAssignments });
};
