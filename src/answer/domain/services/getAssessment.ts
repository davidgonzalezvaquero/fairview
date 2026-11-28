import type { AssessmentFormView, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { AnswerRepository, ParticipantNameReader } from '../ports';
import { loadOpenAssignment, type LoadOpenAssignmentDependencies } from './loadOpenAssignment';
import { resumeAtFirstUnanswered } from './resumeAtFirstUnanswered';

export interface GetAssessmentDependencies extends LoadOpenAssignmentDependencies {
  readonly answers: AnswerRepository;
  readonly names: ParticipantNameReader;
}

/** The reviewer's own form. The view is built field by field so no accountId leaks (D-03). */
export const getAssessment = async (
  input: { readonly actorAccountId: string; readonly assignmentId: string },
  dependencies: GetAssessmentDependencies,
): Promise<Result<AssessmentFormView>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;

  const [questions, answers, names] = await Promise.all([
    dependencies.reviews.listQuestions(review.id),
    dependencies.answers.listAnswers(assignment.id),
    dependencies.names.listDisplayNames(review.id),
  ]);
  const revieweeName = names.get(assignment.revieweeId)?.trim();
  if (!revieweeName) return err('INTERNAL_ERROR', 'Unable to resolve a participant name');

  const sorted = [...questions].sort((left, right) => left.order - right.order);
  const questionIds = new Set(sorted.map((question) => question.id));
  const ownAnswers = answers.filter((answer) => questionIds.has(answer.questionId));

  return ok({
    assignmentId: assignment.id,
    type: assignment.type,
    reviewName: review.name,
    revieweeName,
    anonymousToName: assignment.type === 'PEER' ? revieweeName.split(/\s+/)[0] : undefined,
    periodFrom: review.periodFrom,
    periodTo: review.periodTo,
    deadline: review.windowCloses,
    questions: sorted.map(({ id, order, title, helpText, competency, scaleMin, scaleMax }) => ({
      id,
      order,
      title,
      helpText,
      competency,
      scaleMin,
      scaleMax,
    })),
    answers: ownAnswers.map(({ questionId, rating, comment }) => ({ questionId, rating, comment })),
    resumeIndex: resumeAtFirstUnanswered(sorted, ownAnswers),
  });
};
