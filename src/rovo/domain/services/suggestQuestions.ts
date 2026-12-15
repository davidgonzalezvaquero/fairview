import { err } from '../../../shared/result';
import type { QuestionSuggestion, Result, SuggestQuestionsRequest } from '../../../shared/types';
import type { RovoAuthoringGateway } from '../ports';
import { guardrailQuestionSuggestions } from './guardrailQuestionSuggestions';
import { withTimeout } from './withTimeout';

const LLM_TIMEOUT_MS = 20_000;
const MAX_BRIEF = 1500;
const MAX_CHANGES = 5;
const MAX_CHANGE = 300;
const MAX_KEEP = 30;
const MAX_KEEP_TITLE = 500;
const COUNTS: readonly number[] = [5, 8, 10];

export interface SuggestQuestionsDependencies {
  readonly rovo: RovoAuthoringGateway;
  /** Existing competencies, read after the request is validated. */
  readonly listCompetencies: () => Promise<readonly string[]>;
  readonly timeoutMs?: number;
}

const invalid = (): Result<never> => err('VALIDATION_ERROR', 'Invalid request');

const readTexts = (
  value: unknown,
  maxItems: number,
  maxLength: number,
  trim: boolean,
): readonly string[] | undefined => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maxItems) return undefined;
  const texts: string[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== 'string') return undefined;
    const text = trim ? item.trim() : item;
    if (text.length > maxLength || (trim && text === '')) return undefined;
    texts.push(text);
  }
  return texts;
};

/**
 * Drafts review questions from HR's free text (D-21). Nothing is stored. Any LLM failure,
 * timeout or unusable output is `Rovo unavailable`: the error text is never passed on.
 */
export const suggestQuestions = async (
  request: SuggestQuestionsRequest,
  dependencies: SuggestQuestionsDependencies,
): Promise<Result<readonly QuestionSuggestion[]>> => {
  const { brief, changes, keep, count } = request as unknown as Record<string, unknown>;
  const cleanBrief = typeof brief === 'string' ? brief.trim() : '';
  const cleanChanges = readTexts(changes, MAX_CHANGES, MAX_CHANGE, true);
  const cleanKeep = readTexts(keep, MAX_KEEP, MAX_KEEP_TITLE, false);
  if (
    cleanBrief === '' ||
    cleanBrief.length > MAX_BRIEF ||
    !cleanChanges ||
    !cleanKeep ||
    typeof count !== 'number' ||
    !COUNTS.includes(count)
  ) {
    return invalid();
  }
  const total = count;

  try {
    const existingCompetencies = await dependencies.listCompetencies();
    const raw = await withTimeout(
      () =>
        dependencies.rovo.suggestQuestions({
          brief: cleanBrief,
          changes: cleanChanges,
          keep: cleanKeep,
          existingCompetencies,
          count: total,
        }),
      dependencies.timeoutMs ?? LLM_TIMEOUT_MS,
    );
    return guardrailQuestionSuggestions(raw, {
      keep: cleanKeep,
      existingCompetencies,
      count: total,
    });
  } catch (error) {
    // Only the kind of failure is passed on: the error text could quote the prompt.
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return err('INTERNAL_ERROR', `Rovo unavailable (${timedOut ? 'timeout' : 'call failed'})`);
  }
};
