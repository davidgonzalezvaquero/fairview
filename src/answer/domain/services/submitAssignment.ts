import type {
  Result,
  SubmitAssignmentRequest,
  SubmitAssignmentResponse,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { AnswerRepository } from '../ports';
import { loadOpenAssignment, type LoadOpenAssignmentDependencies } from './loadOpenAssignment';

export interface SubmitAssignmentDependencies extends LoadOpenAssignmentDependencies {
  readonly answers: AnswerRepository;
}

/** Final submission: every question answered; it cannot be edited afterwards. */
export const submitAssignment = async (
  input: SubmitAssignmentRequest & { readonly actorAccountId: string },
  dependencies: SubmitAssignmentDependencies,
): Promise<Result<SubmitAssignmentResponse>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;

  const [questions, answers] = await Promise.all([
    dependencies.reviews.listQuestions(review.id),
    dependencies.answers.listAnswers(assignment.id),
  ]);
  const answered = new Set(answers.map((answer) => answer.questionId));
  if (!questions.every((question) => answered.has(question.id))) {
    return err('VALIDATION_ERROR', 'Answer every question before submitting');
  }

  await dependencies.assignments.updateStatus(assignment.id, 'SUBMITTED');
  return ok({ assignmentId: assignment.id, status: 'SUBMITTED' });
};
