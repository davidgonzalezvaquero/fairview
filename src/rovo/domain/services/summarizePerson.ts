import type { SummaryMaterial } from '../../../insight/domain/ports';
import type { Result } from '../../../shared/types';
import { err } from '../../../shared/result';
import type { PersonSummaryInput, SummaryDraft } from '../entities';
import type { RovoInsightsGateway } from '../ports';
import { guardrailSummary } from './guardrailRovoOutput';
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
const toInput = ({
  comments,
  redactedNames,
  contextNotes,
}: SummaryMaterial): PersonSummaryInput => {
  const redact = (text: string): string => redactForLlm(text, redactedNames);
  return {
    comments: comments
      .map(({ label, competency, text }) => ({
        label,
        competency: redact(competency),
        comment: redact(text),
      }))
      .filter(({ comment }) => comment !== ''),
    contextNotes: contextNotes.map(redact).filter((note) => note !== ''),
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

  let raw: unknown;
  try {
    raw = await withTimeout(
      () => deps.rovo.summarizePerson(input),
      deps.timeoutMs ?? LLM_TIMEOUT_MS,
    );
  } catch {
    // The error is not passed on: it could quote the prompt.
    return err('INTERNAL_ERROR', 'Rovo unavailable');
  }
  return guardrailSummary(raw, material.redactedNames, input.contextNotes.length > 0);
};
