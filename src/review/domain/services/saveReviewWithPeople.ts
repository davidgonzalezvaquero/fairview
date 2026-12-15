import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  AssignmentRepository,
  IdProvider as AssignmentIdProvider,
  RandomSource,
  CollaborationSignalsGateway,
} from '../../../assignment/domain/ports';
import type {
  ParticipantRepository,
  TeamDirectoryGateway,
} from '../../../participant/domain/ports';
import type { Assignment, Participant, Question, Result } from '../../../shared/types';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { IdProvider, ReviewRepository, SaveDraftReviewInput } from '../ports';
import { assignMembersToTeams } from '../../../participant/domain/services/assignMembersToTeams';
import { hasCompleteAssignments } from './hasCompleteAssignments';
import { replaceReviewAssignments } from './replaceReviewAssignments';
import { saveDraftReview } from './saveDraftReview';
import { validateReviewInput } from './validateReviewInput';

export interface SaveReviewDependencies {
  readonly reviews: ReviewRepository;
  readonly ids: IdProvider & AssignmentIdProvider;
  readonly participants: ParticipantRepository;
  readonly directory: TeamDirectoryGateway;
  readonly assignments: AssignmentRepository;
  readonly collaborators: CollaborationSignalsGateway;
  readonly random: RandomSource;
}

export interface SaveReviewOutcome {
  readonly reviewId: string;
  readonly recalculated: boolean;
}

const SIGNALS_FAILED_MESSAGE =
  'Unable to read collaboration signals, so nothing was saved. Try saving again.';
const LAUNCHED_WHILE_SAVING_MESSAGE =
  'The review was launched while saving, so your changes were not saved.';

/**
 * Orchestrates the Draft write, Jira Team members, managers and peer assignment.
 * Signals are read before anything is written; the Self assignments are written last. A
 * failed write leaves the assignments incomplete, so saving again recalculates them.
 */
export const saveReviewWithPeople = async (
  input: SaveDraftReviewInput,
  dependencies: SaveReviewDependencies,
): Promise<Result<SaveReviewOutcome>> => {
  // The form first: with no team selected, reading members would report the wrong error.
  const valid = validateReviewInput(input);
  if (!valid.ok) return valid;

  const availableTeams = await dependencies.directory.listTeams();
  const selectedTeamIds = new Set(input.teamIds);
  const selectedTeams = availableTeams.filter((team) => selectedTeamIds.has(team.id));
  if (selectedTeams.length !== selectedTeamIds.size) {
    return err('VALIDATION_ERROR', 'One or more selected teams are not available');
  }

  const members = await dependencies.directory.listTeamMembers([...selectedTeamIds]);
  // One team per person, deterministic: re-saving never moves anybody.
  const uniqueMembers = assignMembersToTeams(members, input.teamIds);
  if (uniqueMembers.length === 0) {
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
  // Managers are chosen by hand (D-04): re-saving keeps them, a new member starts without one.
  const stored = input.id ? await dependencies.participants.listParticipants(review.id) : [];
  const managerById = new Map(
    stored.map((participant) => [participant.accountId, participant.managerAccountId]),
  );
  const participants: readonly Participant[] = uniqueMembers.map((member) => ({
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

  // Every write below is ignored by SQL once the review is no longer a Draft, and Launch
  // needs complete assignments. Clearing them first means a Launch that lands mid-save
  // fails instead of opening a review with a mix of old and new data. If a write fails,
  // the assignments stay incomplete, so saving again recalculates them.
  const writeDraftAndParticipants = async (): Promise<void> => {
    await dependencies.reviews.saveDraft(review, questions);
    await dependencies.participants.replaceParticipants(review.id, participants);
  };
  if (assignments) {
    await replaceReviewAssignments(
      dependencies.assignments,
      review.id,
      assignments,
      writeDraftAndParticipants,
    );
  } else {
    await writeDraftAndParticipants();
  }

  const after = await dependencies.reviews.getReview(review.id);
  if (after?.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', LAUNCHED_WHILE_SAVING_MESSAGE);
  }
  return ok({ reviewId: review.id, recalculated: recalculate });
};
