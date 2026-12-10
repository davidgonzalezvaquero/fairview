import { collapseCompetency, competencyKey } from '../../../shared/competency';
import { err, ok } from '../../../shared/result';
import type { QuestionSuggestion, Result } from '../../../shared/types';

const MAX_TITLE = 200;
// The prompt asks for 200; the model often runs a little over, and dropping those lost most
// of the set in david-dev (2026-12-10). The wizard field itself has no limit.
const MAX_HELP_TEXT = 400;
const MAX_COMPETENCY = 40;

const URL_PATTERN = /https?:\/\/|www\./i;
const GRADING_PATTERN =
  /\b(?:ratings?|scores?|ranks?|ranking|rankings|better than|worse than|compared to)\b/i;

/** Fixed reasons only: safe to log, never the model text (D-21). */
type FailureReason = 'unreadable output' | 'no usable suggestions';

const unavailable = (reason: FailureReason): Result<readonly QuestionSuggestion[]> =>
  err('INTERNAL_ERROR', `Rovo unavailable (${reason})`);

const parseJson = (raw: unknown): unknown => {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
};

/** Lower-cased, spaces collapsed, no trailing punctuation: the key to spot repeated titles. */
export const normalizeTitle = (title: string): string =>
  title
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/[\s.,;:!?¿¡]+$/u, '');

interface Draft {
  readonly title: string;
  readonly helpText: string;
  readonly competency: string;
}

const toDraft = (item: unknown): Draft | undefined => {
  if (typeof item !== 'object' || item === null) return undefined;
  const { title, helpText, competency } = item as Record<string, unknown>;
  if (typeof title !== 'string' || typeof helpText !== 'string' || typeof competency !== 'string') {
    return undefined;
  }
  const draft = {
    title: title.trim(),
    helpText: helpText.trim(),
    competency: collapseCompetency(competency),
  };
  if (draft.title === '' || draft.competency === '') return undefined;
  if (draft.title.length > MAX_TITLE || draft.helpText.length > MAX_HELP_TEXT) return undefined;
  if (draft.competency.length > MAX_COMPETENCY) return undefined;
  const text = `${draft.title} ${draft.helpText} ${draft.competency}`;
  if (URL_PATTERN.test(text) || GRADING_PATTERN.test(text)) return undefined;
  return draft;
};

/**
 * The LLM output is untrusted (D-21). Only well-formed items pass: no URL, no grade or
 * comparison wording, no repeated or already chosen title. Fewer than `count` is fine; none
 * is an error. `isNewCompetency` is decided here, never by the LLM.
 */
export const guardrailQuestionSuggestions = (
  raw: unknown,
  context: {
    readonly keep: readonly string[];
    readonly existingCompetencies: readonly string[];
    readonly count: number;
  },
): Result<readonly QuestionSuggestion[]> => {
  const value = parseJson(raw);
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return unavailable('unreadable output');
  const { questions } = value as { questions?: unknown };
  if (!Array.isArray(questions)) return unavailable('unreadable output');

  const existing = new Map<string, string>();
  for (const name of context.existingCompetencies) {
    const display = collapseCompetency(name);
    if (display !== '' && !existing.has(competencyKey(display))) {
      existing.set(competencyKey(display), display);
    }
  }
  const seen = new Set(context.keep.map(normalizeTitle));
  const result: QuestionSuggestion[] = [];
  for (const item of questions as unknown[]) {
    if (result.length >= context.count) break;
    const draft = toDraft(item);
    if (!draft) continue;
    const key = normalizeTitle(draft.title);
    if (seen.has(key)) continue;
    seen.add(key);
    const known = existing.get(competencyKey(draft.competency));
    result.push({
      title: draft.title,
      helpText: draft.helpText,
      competency: known ?? draft.competency,
      isNewCompetency: known === undefined,
    });
  }
  return result.length === 0 ? unavailable('no usable suggestions') : ok(result);
};
