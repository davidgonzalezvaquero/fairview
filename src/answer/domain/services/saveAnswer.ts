import type { Result, SaveAnswerRequest, SaveAnswerResponse } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type {
  EvidenceRepository,
  EvidenceSource,
  FilterEvidenceByPeriod,
} from '../../../evidence/domain/ports';
import { toEvidenceView } from '../../../evidence/domain/services/toEvidenceView';
import type { AnswerRepository, Clock, IdProvider } from '../ports';
import { loadOpenAssignment, type LoadOpenAssignmentDependencies } from './loadOpenAssignment';
import { resolveAnswerEvidence, type ResolvedAnswerEvidence } from './resolveAnswerEvidence';

export interface SaveAnswerDependencies extends LoadOpenAssignmentDependencies {
  readonly answers: AnswerRepository;
  readonly ids: IdProvider;
  readonly clock: Clock;
  readonly evidence: EvidenceRepository;
  readonly sources: readonly EvidenceSource[];
  readonly filterByPeriod: FilterEvidenceByPeriod;
}

/** Fits the TEXT column (65,535 bytes) even with multi-byte characters. */
const MAX_COMMENT_LENGTH = 4000;

const MIN_RATING = 1;
const MAX_RATING = 5;

const isRating = (value: number): boolean =>
  Number.isInteger(value) && value >= MIN_RATING && value <= MAX_RATING;

/**
 * Creates or replaces the reviewer's answer to one question. A 1 or 5 without evidence is
 * still saved (autosave); `submitAssignment` is what blocks it.
 */
export const saveAnswer = async (
  input: SaveAnswerRequest & { readonly actorAccountId: string },
  dependencies: SaveAnswerDependencies,
): Promise<Result<SaveAnswerResponse>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;

  if (!isRating(input.rating)) {
    return err(
      'VALIDATION_ERROR',
      `Rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}`,
    );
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
  const savedEvidence = existing ? await dependencies.evidence.listByAnswerIds([existing.id]) : [];
  // Everything is verified before the first write: a rejected link saves nothing.
  let next: ResolvedAnswerEvidence | undefined;
  if (input.evidence !== undefined) {
    const resolved = await resolveAnswerEvidence(
      {
        requested: input.evidence,
        saved: savedEvidence,
        periodFrom: review.periodFrom,
        periodTo: review.periodTo,
        subjectAccountId: assignment.revieweeId,
      },
      dependencies,
    );
    if (!resolved.ok) return resolved;
    next = resolved.value;
  }

  const saved = await dependencies.answers.saveAnswer({
    id: existing?.id ?? dependencies.ids.newId(),
    assignmentId: assignment.id,
    questionId: input.questionId,
    rating: input.rating,
    comment: comment?.trim() ? comment : undefined,
    updatedAt: dependencies.clock.now(),
  });
  if (!saved) {
    // Submitted or closed after the first check: report the current reason.
    const reloaded = await loadOpenAssignment(input, dependencies);
    return reloaded.ok ? err('INTERNAL_ERROR', 'Unable to save the answer') : reloaded;
  }
  if (assignment.status === 'NOT_STARTED') {
    await dependencies.assignments.updateStatus(assignment.id, 'IN_PROGRESS');
  }

  if (!next) return ok({ ...saved, evidence: savedEvidence.map(toEvidenceView) });

  const evidence = next.evidence.map((item) => ({
    id: item.id ?? dependencies.ids.newId(),
    answerId: saved.id,
    type: item.type,
    externalId: item.externalId,
    title: item.title,
    url: item.url,
    suggestedByRovo: item.suggestedByRovo,
  }));
  await dependencies.evidence.replaceForAnswer(saved.id, evidence);

  return ok({
    ...saved,
    evidence: evidence.map(toEvidenceView),
    ...(next.renamed.length > 0 && { renamedEvidenceUrls: next.renamed }),
  });
};
