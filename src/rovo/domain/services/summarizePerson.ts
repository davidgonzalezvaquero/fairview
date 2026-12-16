import type { SummaryMaterial } from '../../../insight/domain/ports';
import type { Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { PersonSummaryInput, SummaryDraft } from '../entities';
import type { RovoInsightsGateway } from '../ports';
import { guardrailContext, guardrailSummary } from './guardrailRovoOutput';
import { redactNames } from './redactNames';
import { withTimeout } from './withTimeout';

// Provisional limits (block 3 contract).
const LLM_TIMEOUT_MS = 15_000;
const MAX_COMMENT_LENGTH = 500;

/** Every free text bound for the LLM goes through here. Cut last, so no name is split. */
export const redactForLlm = (text: string, names: readonly string[]): string =>
  redactNames(text.replace(/https?:\/\/\S+/gi, '[link]'), names)
    .trim()
    .slice(0, MAX_COMMENT_LENGTH);

/** False when there is nothing to redact with: the LLM must not be called (D-03). */
export const canRedact = (names: readonly string[]): boolean =>
  names.length > 0 && names.every((name) => name.trim() !== '');

/** Field by field: nothing else in the material can reach the LLM. */
const toInput = ({ comments, redactedNames }: SummaryMaterial): PersonSummaryInput => {
  const redact = (text: string): string => redactForLlm(text, redactedNames);
  return {
    comments: comments
      .map(({ competency, text }) => ({ competency: redact(competency), comment: redact(text) }))
      .filter(({ comment }) => comment !== ''),
  };
};

/**
 * `Summary by Rovo` from redacted peer comments and project signals. There is no fallback
 * text: when the LLM cannot be called safely or answers anything unexpected, it fails.
 */
export const summarizePerson = async (
  material: SummaryMaterial,
  deps: { rovo: RovoInsightsGateway; timeoutMs?: number },
): Promise<Result<SummaryDraft>> => {
  if (!canRedact(material.redactedNames)) {
    return err('INTERNAL_ERROR', 'Participant names unavailable');
  }
  const input = toInput(material);
  if (input.comments.length === 0) return err('VALIDATION_ERROR', 'No comments to summarize');

  const notes = material.contextNotes
    .map((note) => redactForLlm(note, material.redactedNames))
    .filter((note) => note !== '');
  const timeoutMs = deps.timeoutMs ?? LLM_TIMEOUT_MS;

  // Two calls: what the reviewed person reads never shares a prompt with project signals.
  let raw: unknown;
  let rawContext: unknown;
  try {
    [raw, rawContext] = await Promise.all([
      withTimeout(() => deps.rovo.summarizePerson(input), timeoutMs),
      notes.length > 0
        ? withTimeout(() => deps.rovo.describeContext(notes), timeoutMs)
        : Promise.resolve(undefined),
    ]);
  } catch (error) {
    // Only whether it timed out is passed on: the error itself could quote the prompt.
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return err('INTERNAL_ERROR', timedOut ? 'Rovo timed out' : 'Rovo unavailable');
  }
  const summary = guardrailSummary(raw, material.redactedNames);
  if (!summary.ok) return summary;
  if (notes.length === 0) return ok({ ...summary.value, context: '' });
  const context = guardrailContext(rawContext, material.redactedNames);
  return context.ok ? ok({ ...summary.value, context: context.value }) : context;
};
