import type { InsightSentenceInput, InsightSentences } from '../../../insight/domain/entities';
import { err } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { RovoInsightsGateway } from '../ports';
import { guardrailInsightSentences } from './guardrailInsightSentences';
import { withTimeout } from './withTimeout';

// Provisional (D-08): the timeout keeps the resolver under 25 s.
const LLM_TIMEOUT_MS = 15_000;

/** Version of the prompts: part of the cache key, so changing a prompt regenerates the sentences. */
export const INSIGHT_SENTENCES_VERSION = 1;

/** Facts without the series that are not there, so an empty object never reaches the LLM. */
const hasFacts = (input: InsightSentenceInput): boolean =>
  input.kind === 'REVIEW'
    ? input.facts.competencies.length > 0
    : Object.keys(input.facts).length > 0;

/**
 * Sentences about aggregated figures. The LLM only words them: the figures, direction and
 * streak are calculated by the backend, and the guardrail rejects any other number.
 */
export const writeInsightSentences = async (
  input: InsightSentenceInput,
  deps: { rovo: RovoInsightsGateway; timeoutMs?: number },
): Promise<Result<InsightSentences>> => {
  if (!hasFacts(input)) return err('VALIDATION_ERROR', 'No figures to describe');
  let raw: unknown;
  try {
    raw = await withTimeout(
      () => deps.rovo.writeInsightSentences(input),
      deps.timeoutMs ?? LLM_TIMEOUT_MS,
    );
  } catch {
    // The error is not passed on: it could quote the prompt.
    return err('INTERNAL_ERROR', 'Rovo unavailable');
  }
  return guardrailInsightSentences(raw, input);
};
