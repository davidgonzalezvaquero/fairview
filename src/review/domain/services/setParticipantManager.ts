import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  AssignmentRepository,
  IdProvider,
  RandomSource,
  CollaborationSignalsGateway,
} from '../../../assignment/domain/ports';
import type { PersonKeyProvider } from '../../../insight/domain/ports';
import type { ParticipantRepository, UserNameReader } from '../../../participant/domain/ports';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { Assignment, Participant, Result } from '../../../shared/types';
import type { ReviewRepository } from '../ports';
import { replaceReviewAssignments } from './replaceReviewAssignments';

export interface SetParticipantManagerDependencies {
  readonly reviews: Pick<ReviewRepository, 'getReview'>;
  readonly participants: ParticipantRepository;
  readonly names: UserNameReader;
  readonly assignments: Pick<AssignmentRepository, 'listActivePeers' | 'replaceAssignments'>;
  readonly collaborators: CollaborationSignalsGateway;
  readonly ids: IdProvider;
  readonly random: RandomSource;
  readonly keys: PersonKeyProvider;
}

export interface SetParticipantManagerInput {
  readonly reviewId: string;
  readonly personKey: string;
  /** `null` removes the manager. */
  readonly managerAccountId: string | null;
}

export interface SetParticipantManagerOutcome {
  readonly recalculated: boolean;
}

const SIGNALS_FAILED_MESSAGE =
  'Unable to read collaboration signals, so nothing was saved. Try again.';

/**
 * Chooses (or removes) the manager of one person of a Draft (D-04). If the manager is one
 * of that person's assigned peers, the whole assignment is recalculated without them: the
 * manager never reviews as a peer. Signals are read before anything is written.
 */
export const setParticipantManager = async (
  input: SetParticipantManagerInput,
  dependencies: SetParticipantManagerDependencies,
): Promise<Result<SetParticipantManagerOutcome>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) return err('NOT_FOUND', 'Review not found');
  if (review.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', 'The manager can only be changed in a Draft review');
  }

  const participants = await dependencies.participants.listParticipants(review.id);
  const person = participants.find(
    (participant) => dependencies.keys.keyFor(review.id, participant.accountId) === input.personKey,
  );
  if (!person) return err('NOT_FOUND', 'Person not found in this review');

  const managerId = input.managerAccountId;
  if (managerId !== null) {
    if (managerId === person.accountId) {
      return err('VALIDATION_ERROR', "A person can't be their own manager.");
    }
    const names = await dependencies.names.listDisplayNames([managerId]);
    if (!names.get(managerId)) return err('VALIDATION_ERROR', 'The selected user is not available');
  }

  const activePeers =
    managerId === null ? [] : await dependencies.assignments.listActivePeers(review.id);
  const managerIsPeer =
    managerId !== null &&
    activePeers.some(
      (peer) => peer.revieweeId === person.accountId && peer.reviewerId === managerId,
    );

  if (!managerIsPeer) {
    await dependencies.participants.setManager(review.id, person.accountId, managerId ?? undefined);
    return stillDraft(review.id, dependencies, { recalculated: false });
  }

  const updated: readonly Participant[] = participants.map((participant) =>
    participant.accountId === person.accountId
      ? { ...participant, managerAccountId: managerId }
      : participant,
  );
  let assignments: readonly Assignment[];
  try {
    assignments = await assignPeers(
      {
        reviewId: review.id,
        periodFrom: review.periodFrom,
        periodTo: review.periodTo,
        participants: updated,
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

  await replaceReviewAssignments(dependencies.assignments, review.id, assignments, () =>
    dependencies.participants.setManager(review.id, person.accountId, managerId),
  );
  return stillDraft(review.id, dependencies, { recalculated: true });
};

/** The SQL writes are ignored once the review is launched: report it instead of success. */
const stillDraft = async (
  reviewId: string,
  dependencies: SetParticipantManagerDependencies,
  outcome: SetParticipantManagerOutcome,
): Promise<Result<SetParticipantManagerOutcome>> => {
  const current = await dependencies.reviews.getReview(reviewId);
  return current?.status === 'DRAFT'
    ? ok(outcome)
    : err('VALIDATION_ERROR', 'The manager can only be changed in a Draft review');
};
