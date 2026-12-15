import type {
  Result,
  SubmitAssignmentRequest,
  SubmitAssignmentResponse,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { EvidenceRepository } from '../../../evidence/domain/ports';
import {
  ratingsRequiringEvidence,
  validateEvidence,
} from '../../../evidence/domain/services/validateEvidence';
import type { AnswerRepository } from '../ports';
import { loadOpenAssignment, type LoadOpenAssignmentDependencies } from './loadOpenAssignment';

export interface SubmitAssignmentDependencies extends LoadOpenAssignmentDependencies {
  readonly answers: AnswerRepository;
  readonly evidence: EvidenceRepository;
}

/**
 * Final submission: every question answered and, in peer reviews, evidence for each 1 or 5.
 * It cannot be edited afterwards.
 */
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

  const required = ratingsRequiringEvidence(assignment.type);
  const questionIds = new Set(questions.map((question) => question.id));
  const needingEvidence = answers.filter(
    (answer) => questionIds.has(answer.questionId) && required.includes(answer.rating),
  );
  if (needingEvidence.length > 0) {
    const evidence = await dependencies.evidence.listByAnswerIds(
      needingEvidence.map((answer) => answer.id),
    );
    for (const answer of needingEvidence) {
      const valid = validateEvidence({
        assignmentType: assignment.type,
        rating: answer.rating,
        evidenceCount: evidence.filter((item) => item.answerId === answer.id).length,
      });
      if (!valid.ok) return valid;
    }
  }

  await dependencies.assignments.updateStatus(assignment.id, 'SUBMITTED');
  return ok({ assignmentId: assignment.id, status: 'SUBMITTED' });
};
