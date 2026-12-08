import { isReviewVisibleTo } from '../../../review/domain/services/isReviewVisibleTo';
import type {
  Assignment,
  MyAssignmentTaskView,
  MyAssignmentsView,
  MyReviewCardView,
  Result,
  Review,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type {
  AnswerRepository,
  AssessmentReviewReader,
  ParticipantNameReader,
  ReviewerAssignmentRepository,
} from '../ports';

export interface BuildMyAssignmentsDependencies {
  readonly assignments: ReviewerAssignmentRepository;
  readonly reviews: AssessmentReviewReader;
  readonly answers: AnswerRepository;
  readonly names: ParticipantNameReader;
}

/** Self first, then by reviewee name. */
const compareTasks = (left: MyAssignmentTaskView, right: MyAssignmentTaskView): number => {
  if (left.type !== right.type) return left.type === 'SELF' ? -1 : 1;
  return left.revieweeName.localeCompare(right.revieweeName);
};

const buildCard = async (
  review: Review,
  pending: readonly Assignment[],
  dependencies: BuildMyAssignmentsDependencies,
): Promise<Result<MyReviewCardView>> => {
  const [questions, names] = await Promise.all([
    dependencies.reviews.listQuestions(review.id),
    dependencies.names.listDisplayNames(review.id),
  ]);
  const questionIds = new Set(questions.map((question) => question.id));
  const tasks: MyAssignmentTaskView[] = [];

  for (const assignment of pending) {
    const revieweeName = names.get(assignment.revieweeId)?.trim();
    if (!revieweeName) return err('INTERNAL_ERROR', 'Unable to resolve a participant name');
    const answers = await dependencies.answers.listAnswers(assignment.id);
    const answeredCount = answers.filter((answer) => questionIds.has(answer.questionId)).length;
    tasks.push({
      assignmentId: assignment.id,
      type: assignment.type,
      revieweeName,
      status: answeredCount === 0 ? 'NOT_STARTED' : 'IN_PROGRESS',
      answeredCount,
      questionCount: questions.length,
    });
  }

  return ok({
    reviewId: review.id,
    reviewName: review.name,
    periodFrom: review.periodFrom,
    periodTo: review.periodTo,
    windowCloses: review.windowCloses,
    ...(review.isSample ? { isSample: true } : {}),
    pendingCount: tasks.length,
    tasks: tasks.sort(compareTasks),
  });
};

/** My reviews: one card per Open review where the actor still has something to submit. */
export const buildMyAssignments = async (
  input: { readonly actorAccountId: string; readonly reviewId?: string },
  dependencies: BuildMyAssignmentsDependencies,
): Promise<Result<MyAssignmentsView>> => {
  const assigned = await dependencies.assignments.listByReviewer(input.actorAccountId);
  const pending = assigned.filter(
    (assignment) =>
      assignment.reviewerId === input.actorAccountId &&
      !assignment.removedAt &&
      assignment.status !== 'SUBMITTED' &&
      (!input.reviewId || assignment.reviewId === input.reviewId),
  );
  const cards: MyReviewCardView[] = [];

  for (const reviewId of new Set(pending.map((assignment) => assignment.reviewId))) {
    const review = await dependencies.reviews.getReview(reviewId);
    if (review?.status !== 'OPEN') continue;
    // D-07: a sample is only visible to whoever loaded it.
    if (!isReviewVisibleTo(review, input.actorAccountId)) continue;
    const card = await buildCard(
      review,
      pending.filter((assignment) => assignment.reviewId === reviewId),
      dependencies,
    );
    if (!card.ok) return card;
    cards.push(card.value);
  }

  // Closest deadline first.
  return ok({
    reviews: cards.sort((left, right) => left.windowCloses.localeCompare(right.windowCloses)),
  });
};
