import { isReviewVisibleTo } from '../../../review/domain/services/isReviewVisibleTo';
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

/**
 * The pending ones, of Open reviews, among the actor's own assignments. A sample review
 * (D-07) only counts for whoever loaded it.
 */
const listPending = async (
  actorAccountId: string,
  assignments: readonly Assignment[],
  dependencies: SelectSuggestionTargetDependencies,
): Promise<readonly OpenAssignment[]> => {
  const pending = assignments.filter((assignment) => assignment.status !== 'SUBMITTED');
  const reviewIds = [...new Set(pending.map((assignment) => assignment.reviewId))];
  const reviews = await Promise.all(reviewIds.map((id) => dependencies.reviews.getReview(id)));
  return pending.flatMap((assignment) => {
    const review = reviews.find((item) => item?.id === assignment.reviewId);
    const usable =
      review?.status === 'OPEN' && isReviewVisibleTo(review, actorAccountId);
    return review && usable ? [{ assignment, review }] : [];
  });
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

interface Matches {
  readonly options: readonly QuestionOption[];
  /** The identifiers point at nothing of the actor's: they were all dropped. */
  readonly ignored: boolean;
}

/**
 * Options the inputs point at. Identifiers that are unknown, invented or someone else's
 * are indistinguishable: all of them are ignored and every own pending option is returned.
 */
const matchOptions = async (
  { actorAccountId, reviewId, assignmentId, questionId }: Input,
  dependencies: SelectSuggestionTargetDependencies,
): Promise<Result<Matches>> => {
  const own = (await dependencies.assignments.listByReviewer(actorAccountId)).filter(
    (assignment) => assignment.reviewerId === actorAccountId && !assignment.removedAt,
  );
  const named = own.filter(
    (assignment) =>
      (!assignmentId || assignment.id === assignmentId) &&
      (!reviewId || assignment.reviewId === reviewId),
  );

  if (named.length > 0 || (!assignmentId && !reviewId)) {
    let assessments: readonly OpenAssignment[];
    if (assignmentId) {
      const loaded = await loadOpenAssignment({ actorAccountId, assignmentId }, dependencies);
      if (!loaded.ok) return loaded;
      assessments = [loaded.value];
    } else {
      assessments = await listPending(actorAccountId, named, dependencies);
    }
    const options = await listQuestionOptions(assessments, questionId, dependencies);
    if (options.length > 0 || !questionId) return ok({ options, ignored: false });
  }

  const pending = await listPending(actorAccountId, own, dependencies);
  const options = await listQuestionOptions(pending, undefined, dependencies);
  return ok({ options, ignored: true });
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
 * with several, or with identifiers that had to be ignored, the actor chooses among their
 * own pending assessments.
 */
export const selectSuggestionTarget = async (
  input: Input,
  dependencies: SelectSuggestionTargetDependencies,
): Promise<Result<SuggestionTarget>> => {
  const matches = await matchOptions(input, dependencies);
  if (!matches.ok) return matches;

  const { options, ignored } = matches.value;
  const [first] = options;
  if (!first) return err('NOT_FOUND', 'No pending assessment found');
  // Never choose for the actor when what they asked for was not found.
  if (options.length === 1 && !ignored) {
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
