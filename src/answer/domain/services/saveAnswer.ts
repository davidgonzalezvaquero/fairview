import type { Result, SaveAnswerRequest } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Answer } from '../entities';
import type { AnswerRepository, Clock, IdProvider } from '../ports';
import { loadOpenAssignment, type LoadOpenAssignmentDependencies } from './loadOpenAssignment';

export interface SaveAnswerDependencies extends LoadOpenAssignmentDependencies {
  readonly answers: AnswerRepository;
  readonly ids: IdProvider;
  readonly clock: Clock;
}

/** Fits the TEXT column (65,535 bytes) even with multi-byte characters. */
const MAX_COMMENT_LENGTH = 4000;

const isRating = (value: number): boolean => Number.isInteger(value) && value >= 1 && value <= 5;

/** Creates or replaces the reviewer's answer to one question. */
export const saveAnswer = async (
  input: SaveAnswerRequest & { readonly actorAccountId: string },
  dependencies: SaveAnswerDependencies,
): Promise<Result<Answer>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;

  if (!isRating(input.rating)) {
    return err('VALIDATION_ERROR', 'Rating must be a whole number from 1 to 5');
  }
  const comment: unknown = input.comment;
  if (comment !== undefined && typeof comment !== 'string') {
    return err('VALIDATION_ERROR', 'Comment must be text');
  }
  if (comment !== undefined && comment.length > MAX_COMMENT_LENGTH) {
    return err('VALIDATION_ERROR', `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`);
  }
  const questions = await dependencies.reviews.listQuestions(review.id);
  if (!questions.some((question) => question.id === input.questionId)) {
    return err('VALIDATION_ERROR', 'The question does not belong to this review');
  }

  const existing = (await dependencies.answers.listAnswers(assignment.id)).find(
    (answer) => answer.questionId === input.questionId,
  );
  const saved = await dependencies.answers.saveAnswer({
    id: existing?.id ?? dependencies.ids.newId(),
    assignmentId: assignment.id,
    questionId: input.questionId,
    rating: input.rating,
    comment: comment?.trim() ? comment : undefined,
    updatedAt: dependencies.clock.now(),
  });
  if (assignment.status === 'NOT_STARTED') {
    await dependencies.assignments.updateStatus(assignment.id, 'IN_PROGRESS');
  }

  return ok(saved);
};
