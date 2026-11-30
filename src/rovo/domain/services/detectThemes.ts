import type { ThemeMaterial } from '../../../insight/domain/ports';
import type { Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { ThemeDetectionInput, ThemeDraft } from '../entities';
import type { RovoInsightsGateway } from '../ports';
import { guardrailThemes } from './guardrailRovoOutput';
import { canRedact, redactForLlm } from './summarizePerson';
import { withTimeout } from './withTimeout';

// Provisional limits (block 3 contract); the timeout keeps the resolver under 25 s.
const LLM_TIMEOUT_MS = 15_000;
const MAX_COMMENTS = 200;
const MAX_THEMES = 4;

const toInput = ({ comments, redactedNames }: ThemeMaterial): ThemeDetectionInput => ({
  comments: comments
    .map(({ ref, competency, text }) => ({
      ref,
      competency: redactForLlm(competency, redactedNames),
      comment: redactForLlm(text, redactedNames),
    }))
    .filter(({ comment }) => comment !== '')
    .slice(0, MAX_COMMENTS),
  maxThemes: MAX_THEMES,
});

/**
 * Recurring themes of redacted comments. The LLM only names them and points at references:
 * counting, scope and thresholds stay in the insight domain.
 */
export const detectThemes = async (
  material: ThemeMaterial,
  deps: { rovo: RovoInsightsGateway; timeoutMs?: number },
): Promise<Result<readonly ThemeDraft[]>> => {
  if (!canRedact(material.redactedNames)) {
    return err('INTERNAL_ERROR', 'Participant names unavailable');
  }
  const input = toInput(material);
  if (input.comments.length === 0) return ok([]);

  let raw: unknown;
  try {
    raw = await withTimeout(() => deps.rovo.detectThemes(input), deps.timeoutMs ?? LLM_TIMEOUT_MS);
  } catch {
    // The error is not passed on: it could quote the prompt.
    return err('INTERNAL_ERROR', 'Rovo unavailable');
  }
  const allowedRefs = input.comments.map(({ ref }) => ref);
  return guardrailThemes(raw, allowedRefs, material.redactedNames);
};
