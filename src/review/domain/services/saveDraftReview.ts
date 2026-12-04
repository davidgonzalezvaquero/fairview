import type { Question, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import { requiresAssignmentRecalculation, type Review } from '../entities';
import type { IdProvider, ReviewRepository, SaveDraftReviewInput } from '../ports';
import { normalizeQuestions, validateReviewInput } from './validateReviewInput';

export interface SaveDraftReviewDependencies {
  readonly repository: ReviewRepository;
  readonly ids: IdProvider;
}

export interface SaveDraftReviewOutcome {
  readonly review: Review;
  /** Peer assignment is expensive: only a period or team change triggers it. */
  readonly recalculateAssignments: boolean;
}

const toQuestion = (
  input: SaveDraftReviewInput['questions'][number],
  reviewId: string,
  order: number,
  ids: IdProvider,
): Question => ({
  id: input.id?.trim() || ids.newId(),
  reviewId,
  order,
  title: input.title.trim(),
  helpText: input.helpText?.trim() || undefined,
  // The wizard only edits the title: the competency follows it, so a rename reaches every screen.
  competency: input.title.trim() || input.competency.trim(),
  scaleMin: 1 as const,
  scaleMax: 5 as const,
});

/** Creates or updates a Draft. Status and timestamps are owned by the backend. */
export const saveDraftReview = async (
  input: SaveDraftReviewInput,
  dependencies: SaveDraftReviewDependencies,
): Promise<Result<SaveDraftReviewOutcome>> => {
  const validation = validateReviewInput(input);
  if (!validation.ok) {
    return validation;
  }

  const previous = input.id ? await dependencies.repository.getReview(input.id) : null;
  if (input.id && !previous) {
    return err('NOT_FOUND', 'Review not found');
  }
  if (previous && previous.status !== 'DRAFT') {
    return err('VALIDATION_ERROR', 'Only Draft reviews can be edited');
  }

  const reviewId = previous?.id ?? dependencies.ids.newId();
  const review: Review = {
    id: reviewId,
    name: input.name.trim(),
    status: 'DRAFT',
    periodFrom: input.periodFrom,
    periodTo: input.periodTo,
    windowOpens: input.windowOpens,
    windowCloses: input.windowCloses,
    teamIds: Array.from(new Set(input.teamIds)),
    createdBy: previous?.createdBy ?? input.actorAccountId,
  };

  const questions = normalizeQuestions(input.questions).map((question, index) =>
    toQuestion(question, reviewId, index + 1, dependencies.ids),
  );

  await dependencies.repository.saveDraft(review, questions);

  return ok({
    review,
    recalculateAssignments: previous
      ? requiresAssignmentRecalculation(previous, review)
      : true,
  });
};
