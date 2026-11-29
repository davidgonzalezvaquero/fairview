import { logFailure, logRejection } from '../../answer/resolvers/logFailure';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { SuggestEvidenceActionInput, SuggestEvidenceActionResponse } from '../domain/entities';
import { selectSuggestionTarget } from '../domain/services/selectSuggestionTarget';
import { suggestEvidence } from '../domain/services/suggestEvidence';
import { suggestEvidenceDependencies } from './dependencies';

const NAME = 'suggestEvidenceAction';

/** Set by the platform. TODO(D-08): the path is unverified on the site for actions. */
interface ActionContext {
  readonly principal?: { readonly accountId?: unknown };
  readonly accountId?: unknown;
}

type RawInputs = Partial<Record<keyof SuggestEvidenceActionInput, unknown>>;

/** Blank means absent; `null` means the value is not a string. */
const parseInput = (value: unknown): string | undefined | null => {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'string' ? value.trim() || undefined : null;
};

/** Only the three declared inputs are read. */
const parseInputs = (payload: unknown): SuggestEvidenceActionInput | undefined => {
  const source: RawInputs = typeof payload === 'object' && payload !== null ? payload : {};
  const reviewId = parseInput(source.reviewId);
  const questionId = parseInput(source.questionId);
  const assignmentId = parseInput(source.assignmentId);
  if (reviewId === null || questionId === null || assignmentId === null) return undefined;
  return { reviewId, questionId, assignmentId };
};

/**
 * Rovo action `suggest-evidence`: same use case and permissions as the UI. The actor comes
 * from the invocation context, never from the inputs.
 */
export const handler = async (
  payload: unknown,
  context?: ActionContext,
): Promise<Result<SuggestEvidenceActionResponse>> => {
  const actorAccountId = context?.principal?.accountId ?? context?.accountId;
  try {
    if (typeof actorAccountId !== 'string' || !actorAccountId) {
      return logRejection(NAME, err('FORBIDDEN', 'You cannot access this assessment'));
    }
    const inputs = parseInputs(payload);
    if (!inputs) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));

    await runMigrations();
    const target = await selectSuggestionTarget(
      { ...inputs, actorAccountId },
      suggestEvidenceDependencies,
    );
    if (!target.ok) return logRejection(NAME, target);
    if (target.value.kind === 'CHOICES') return ok({ choices: target.value.choices });

    const { reviewId, assignmentId, questionId } = target.value;
    const result = await suggestEvidence(
      { actorAccountId, reviewId, assignmentId, questionId },
      suggestEvidenceDependencies,
    );
    return logRejection(NAME, result);
  } catch (error) {
    logFailure(NAME, error);
    return err('INTERNAL_ERROR', 'Unable to load evidence');
  }
};
