import type { AssignmentRepository } from '../../../assignment/domain/ports';
import type { Assignment } from '../../../shared/types';

/**
 * Replaces the whole assignment set of a Draft. Old rows are cleared first so a failed
 * write cannot leave them behind; `beforeWrite` runs between the clear and the new rows.
 * Self rows go last: they mark the set as complete (see hasCompleteAssignments).
 */
export const replaceReviewAssignments = async (
  repository: Pick<AssignmentRepository, 'replaceAssignments'>,
  reviewId: string,
  assignments: readonly Assignment[],
  beforeWrite: () => Promise<void> = async () => undefined,
): Promise<void> => {
  await repository.replaceAssignments(reviewId, []);
  await beforeWrite();
  await repository.replaceAssignments(reviewId, [
    ...assignments.filter((assignment) => assignment.type !== 'SELF'),
    ...assignments.filter((assignment) => assignment.type === 'SELF'),
  ]);
};
