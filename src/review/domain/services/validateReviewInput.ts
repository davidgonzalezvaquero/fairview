import type { Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { SaveDraftReviewInput } from '../ports';

export const normalizeQuestions = (
  questions: SaveDraftReviewInput['questions'],
): SaveDraftReviewInput['questions'] =>
  questions.filter(
    (question) =>
      question.title.trim().length > 0 ||
      (question.helpText?.trim().length ?? 0) > 0 ||
      question.competency.trim().length > 0,
  );

/** All review rules are evaluated in the backend; the UI only paints the result. */
export const validateReviewInput = (input: SaveDraftReviewInput): Result<void> => {
  if (input.name.trim().length === 0) {
    return err('VALIDATION_ERROR', 'Review name is required');
  }
  if (input.periodFrom >= input.periodTo) {
    return err('VALIDATION_ERROR', 'Period From must be before To');
  }
  if (input.windowOpens >= input.windowCloses) {
    return err('VALIDATION_ERROR', 'Window Opens must be before Closes');
  }
  if (input.teamIds.length === 0) {
    return err('VALIDATION_ERROR', 'Select at least one team');
  }
  if (normalizeQuestions(input.questions).length === 0) {
    return err('VALIDATION_ERROR', 'Add at least one question');
  }
  return ok(undefined);
};
