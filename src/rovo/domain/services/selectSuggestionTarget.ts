import type { Assignment, Question, Result, Review } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type {
  AssessmentReviewReader,
  ParticipantNameReader,
  ReviewerAssignmentRepository,
} from '../../../answer/domain/ports';
import {
  loadOpenAssignment,
  type OpenAssignment,
} from '../../../answer/domain/services/loadOpenAssignment';
import type { SuggestEvidenceActionInput, SuggestEvidenceChoice } from '../entities';

export interface SelectSuggestionTargetDependencies {
  readonly assignments: ReviewerAssignmentRepository;
  readonly reviews: AssessmentReviewReader;
  readonly names: ParticipantNameReader;
}

export type SuggestionTarget =
  | {
      readonly kind: 'TARGET';
      readonly reviewId: string;
      readonly assignmentId: string;
      readonly questionId: string;
    }
  | { readonly kind: 'CHOICES'; readonly choices: readonly SuggestEvidenceChoice[] };

interface QuestionOption {
  readonly assignment: Assignment;
  readonly review: Review;
  readonly question: Question;
}

type Input = SuggestEvidenceActionInput & { readonly actorAccountId: string };

/** The actor's own pending assessments of Open reviews that match the inputs. */
const listOwnAssessments = async (
  { actorAccountId, reviewId, assignmentId }: Input,
  dependencies: SelectSuggestionTargetDependencies,
): Promise<Result<readonly OpenAssignment[]>> => {
  if (assignmentId) {
    const loaded = await loadOpenAssignment({ actorAccountId, assignmentId }, dependencies);
    if (!loaded.ok) return loaded;
    if (reviewId && loaded.value.review.id !== reviewId) {
      return err('NOT_FOUND', 'Assessment not found');
    }
    return ok([loaded.value]);
  }

  const own = (await dependencies.assignments.listByReviewer(actorAccountId)).filter(
    (assignment) =>
      assignment.reviewerId === actorAccountId &&
      !assignment.removedAt &&
      (!reviewId || assignment.reviewId === reviewId),
  );
  if (reviewId && own.length === 0) return err('FORBIDDEN', 'You cannot access this assessment');

  const pending = own.filter((assignment) => assignment.status !== 'SUBMITTED');
  const reviewIds = [...new Set(pending.map((assignment) => assignment.reviewId))];
  const reviews = await Promise.all(reviewIds.map((id) => dependencies.reviews.getReview(id)));
  return ok(
    pending.flatMap((assignment) => {
      const review = reviews.find((item) => item?.id === assignment.reviewId);
      return review?.status === 'OPEN' ? [{ assignment, review }] : [];
    }),
  );
};

const listQuestionOptions = async (
  assessments: readonly OpenAssignment[],
  questionId: string | undefined,
  dependencies: SelectSuggestionTargetDependencies,
): Promise<readonly QuestionOption[]> => {
  const options = await Promise.all(
    assessments.map(async ({ assignment, review }) => {
      const questions = await dependencies.reviews.listQuestions(review.id);
      return questions
        .filter((question) => !questionId || question.id === questionId)
        .sort((left, right) => left.order - right.order)
        .map((question) => ({ assignment, review, question }));
    }),
  );
  return options.flat();
};

/** Built field by field: names only for the actor's own assessments, never an accountId. */
const toChoices = async (
  options: readonly QuestionOption[],
  dependencies: SelectSuggestionTargetDependencies,
): Promise<Result<readonly SuggestEvidenceChoice[]>> => {
  const reviewIds = [...new Set(options.map(({ review }) => review.id))];
  const names = new Map(
    await Promise.all(
      reviewIds.map(async (id) => [id, await dependencies.names.listDisplayNames(id)] as const),
    ),
  );

  const choices: SuggestEvidenceChoice[] = [];
  for (const { assignment, review, question } of options) {
    const revieweeName = names.get(review.id)?.get(assignment.revieweeId)?.trim();
    if (!revieweeName) return err('INTERNAL_ERROR', 'Unable to resolve a participant name');
    choices.push({
      reviewId: review.id,
      assignmentId: assignment.id,
      questionId: question.id,
      reviewName: review.name,
      revieweeName,
      competency: question.competency,
    });
  }
  return ok(choices);
};

/**
 * Picks the assessment question the Rovo action works on. With a single match it is used;
 * with several, the actor chooses among their own pending assessments.
 */
export const selectSuggestionTarget = async (
  input: Input,
  dependencies: SelectSuggestionTargetDependencies,
): Promise<Result<SuggestionTarget>> => {
  const assessments = await listOwnAssessments(input, dependencies);
  if (!assessments.ok) return assessments;

  const options = await listQuestionOptions(assessments.value, input.questionId, dependencies);
  const [first] = options;
  if (!first) return err('NOT_FOUND', 'No pending assessment found');
  if (options.length === 1) {
    return ok({
      kind: 'TARGET',
      reviewId: first.review.id,
      assignmentId: first.assignment.id,
      questionId: first.question.id,
    });
  }

  const choices = await toChoices(options, dependencies);
  return choices.ok ? ok({ kind: 'CHOICES', choices: choices.value }) : choices;
};
