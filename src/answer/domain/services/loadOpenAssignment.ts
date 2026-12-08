import { isReviewVisibleTo } from '../../../review/domain/services/isReviewVisibleTo';
import type { Assignment, Result, Review } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { AssessmentReviewReader, ReviewerAssignmentRepository } from '../ports';

export interface LoadOpenAssignmentDependencies {
  readonly assignments: ReviewerAssignmentRepository;
  readonly reviews: AssessmentReviewReader;
}

export interface OpenAssignment {
  readonly assignment: Assignment;
  readonly review: Review;
}

/** Access rule shared by get, save and submit: own, pending assignment of an Open review. */
export const loadOpenAssignment = async (
  input: { readonly actorAccountId: string; readonly assignmentId: string },
  dependencies: LoadOpenAssignmentDependencies,
): Promise<Result<OpenAssignment>> => {
  const assignment = await dependencies.assignments.findAssignment(input.assignmentId);
  if (!assignment || assignment.removedAt) return err('NOT_FOUND', 'Assessment not found');
  if (assignment.reviewerId !== input.actorAccountId) {
    return err('FORBIDDEN', 'You cannot access this assessment');
  }

  const review = await dependencies.reviews.getReview(assignment.reviewId);
  if (!review) return err('NOT_FOUND', 'Review not found');
  // D-07: same answer as a missing review, so a sample does not reveal itself.
  if (!isReviewVisibleTo(review, input.actorAccountId)) {
    return err('NOT_FOUND', 'Review not found');
  }
  if (review.status !== 'OPEN') return err('VALIDATION_ERROR', 'This review is not open');
  if (assignment.status === 'SUBMITTED') {
    return err('VALIDATION_ERROR', 'This assessment has already been submitted');
  }

  return ok({ assignment, review });
};
