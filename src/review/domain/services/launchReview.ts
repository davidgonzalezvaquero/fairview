import type { AssignmentRepository } from '../../../assignment/domain/ports';
import type { ParticipantRepository } from '../../../participant/domain/ports';
import type { LaunchReviewRequest, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Review } from '../entities';
import type { Clock, ReviewLaunchRepository } from '../ports';
import { hasCompleteAssignments } from './hasCompleteAssignments';

export interface LaunchReviewDependencies {
  readonly reviews: ReviewLaunchRepository;
  readonly participants: Pick<ParticipantRepository, 'listParticipants'>;
  readonly assignments: Pick<AssignmentRepository, 'listSelfRevieweeIds'>;
  readonly clock: Clock;
}

const NOT_DRAFT_MESSAGE = 'Only Draft reviews can be launched';
const INCOMPLETE_MESSAGE = 'Assignments are incomplete. Save the draft again before launching.';

/** Draft -> Open, once. Permissions are checked by the resolver. */
export const launchReview = async (
  input: LaunchReviewRequest,
  dependencies: LaunchReviewDependencies,
): Promise<Result<Review>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) {
    return err('NOT_FOUND', 'Review not found');
  }
  if (review.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', NOT_DRAFT_MESSAGE);
  }

  const [participants, selfRevieweeIds] = await Promise.all([
    dependencies.participants.listParticipants(review.id),
    dependencies.assignments.listSelfRevieweeIds(review.id),
  ]);
  const participantIds = participants.map((participant) => participant.accountId);
  if (!hasCompleteAssignments(participantIds, selfRevieweeIds)) {
    return err('VALIDATION_ERROR', INCOMPLETE_MESSAGE);
  }

  const launchedAt = dependencies.clock.now();
  // markLaunched re-checks Draft and completeness atomically: a save may be under way.
  const launched = await dependencies.reviews.markLaunched(review.id, launchedAt);
  if (!launched) {
    const current = await dependencies.reviews.getReview(review.id);
    return err(
      'VALIDATION_ERROR',
      current?.status === 'DRAFT' ? INCOMPLETE_MESSAGE : NOT_DRAFT_MESSAGE,
    );
  }

  return ok({ ...review, status: 'OPEN', launchedAt });
};
