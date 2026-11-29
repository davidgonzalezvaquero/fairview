import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  AssignmentRepository,
  IdProvider as AssignmentIdProvider,
  RandomSource,
  TeamworkGraphGateway,
} from '../../../assignment/domain/ports';
import type {
  ParticipantRepository,
  TeamDirectoryGateway,
} from '../../../participant/domain/ports';
import type { Assignment, Participant, Question, Result } from '../../../shared/types';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { IdProvider, ReviewRepository, SaveDraftReviewInput } from '../ports';
import { hasCompleteAssignments } from './hasCompleteAssignments';
import { saveDraftReview } from './saveDraftReview';

export interface SaveReviewDependencies {
  readonly reviews: ReviewRepository;
  readonly ids: IdProvider & AssignmentIdProvider;
  readonly participants: ParticipantRepository;
  readonly directory: TeamDirectoryGateway;
  readonly assignments: AssignmentRepository;
  readonly collaborators: TeamworkGraphGateway;
  readonly random: RandomSource;
}

export interface SaveReviewOutcome {
  readonly reviewId: string;
  readonly recalculated: boolean;
}

const SIGNALS_FAILED_MESSAGE =
  'Unable to read collaboration signals, so nothing was saved. Try saving again.';

/**
 * Orchestrates the Draft write, Jira Team members, managers and peer assignment.
 * Signals are read before anything is written, and the Draft is written last. A
 * failed write leaves the assignments incomplete, so saving again recalculates them.
 */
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

  // The Draft is only prepared here; it is persisted once assignment has succeeded.
  let questions: readonly Question[] = [];
  const saved = await saveDraftReview(input, {
    repository: {
      listReviews: (query) => dependencies.reviews.listReviews(query),
      getReview: (id) => dependencies.reviews.getReview(id),
      listQuestions: (reviewId) => dependencies.reviews.listQuestions(reviewId),
      saveDraft: async (review, prepared) => {
        questions = prepared;
        return review;
      },
    },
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
  const recalculate =
    recalculateAssignments ||
    !hasCompleteAssignments(
      participants.map((participant) => participant.accountId),
      await dependencies.assignments.listSelfRevieweeIds(review.id),
    );
  let assignments: readonly Assignment[] | undefined;
  if (recalculate) {
    try {
      assignments = await assignPeers(
        {
          reviewId: review.id,
          periodFrom: review.periodFrom,
          periodTo: review.periodTo,
          participants,
        },
        {
          collaborators: dependencies.collaborators,
          ids: dependencies.ids,
          random: dependencies.random,
        },
      );
    } catch (error) {
      logError('Peer assignment failed', error);
      return err('INTERNAL_ERROR', SIGNALS_FAILED_MESSAGE);
    }
  }

  // The review may have been launched while signals were being read.
  if (input.id) {
    const current = await dependencies.reviews.getReview(review.id);
    if (current?.status !== 'DRAFT') {
      return err('VALIDATION_ERROR', 'Only Draft reviews can be edited');
    }
  }

  // Old assignments are cleared first so a failed write cannot leave them behind.
  if (assignments) await dependencies.assignments.replaceAssignments(review.id, []);
  await dependencies.participants.replaceParticipants(review.id, participants);
  if (assignments) {
    // Self rows go last: they mark the set as complete (see hasCompleteAssignments).
    await dependencies.assignments.replaceAssignments(review.id, [
      ...assignments.filter((assignment) => assignment.type !== 'SELF'),
      ...assignments.filter((assignment) => assignment.type === 'SELF'),
    ]);
  }
  try {
    await dependencies.reviews.saveDraft(review, questions);
  } catch (error) {
    // The new assignments do not match the stored Draft: drop them so a retry recalculates.
    if (assignments) {
      await dependencies.assignments
        .replaceAssignments(review.id, [])
        .catch((cleanupError: unknown) => logError('Assignment cleanup failed', cleanupError));
    }
    throw error;
  }

  return ok({ reviewId: review.id, recalculated: recalculate });
};
