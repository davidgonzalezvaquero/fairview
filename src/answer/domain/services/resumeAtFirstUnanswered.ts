import type { Question } from '../../../shared/types';
import type { Answer } from '../entities';

/**
 * Zero-based index, in `order`, of the first unanswered question;
 * the last one if all are answered.
 */
export const resumeAtFirstUnanswered = (
  questions: readonly Question[],
  answers: readonly Answer[],
): number => {
  const answered = new Set(answers.map((answer) => answer.questionId));
  const sorted = [...questions].sort((left, right) => left.order - right.order);
  const index = sorted.findIndex((question) => !answered.has(question.id));
  return index === -1 ? Math.max(sorted.length - 1, 0) : index;
};
