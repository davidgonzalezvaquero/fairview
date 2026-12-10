import type { Result } from '../../../shared/types';
import { collapseCompetency } from '../../../shared/competency';
import { err, ok } from '../../../shared/result';
import type { SaveDraftReviewInput } from '../ports';

const MAX_TITLE_LENGTH = 500;
const MAX_COMPETENCY_LENGTH = 255;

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
  const questions = normalizeQuestions(input.questions);
  if (questions.length === 0) {
    return err('VALIDATION_ERROR', 'Add at least one question');
  }
  if (questions.some((question) => question.title.trim().length === 0)) {
    return err('VALIDATION_ERROR', 'Each question needs a question text');
  }
  if (questions.some((question) => collapseCompetency(question.competency).length === 0)) {
    return err('VALIDATION_ERROR', 'Each question needs a competency');
  }
  // Column sizes in schema.ts: questions.title VARCHAR(500), questions.competency VARCHAR(255).
  if (questions.some((question) => question.title.trim().length > MAX_TITLE_LENGTH)) {
    return err('VALIDATION_ERROR', `Question text can't exceed ${MAX_TITLE_LENGTH} characters`);
  }
  if (
    questions.some(
      (question) => collapseCompetency(question.competency).length > MAX_COMPETENCY_LENGTH,
    )
  ) {
    return err('VALIDATION_ERROR', `Competency can't exceed ${MAX_COMPETENCY_LENGTH} characters`);
  }
  return ok(undefined);
};
