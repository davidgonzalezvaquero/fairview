import type { Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { SummaryDraft, ThemeDraft } from '../entities';
import { redactNames } from './redactNames';

const rejected = (): Result<readonly string[]> => err('VALIDATION_ERROR', 'Rovo output rejected');

const parseJson = (raw: unknown): unknown => {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * The LLM output is untrusted. Only `{ refs: string[] }` with known, unique references passes,
 * so no rating, ranking, person or filtered-out item can get through. Empty is rejected too:
 * the caller falls back.
 */
export const guardrailRovoOutput = (
  raw: unknown,
  allowedRefs: readonly string[],
  maxItems: number,
): Result<readonly string[]> => {
  const value = parseJson(raw);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return rejected();
  if (Object.keys(value).join() !== 'refs' || !('refs' in value)) return rejected();
  const { refs } = value;
  if (!Array.isArray(refs) || refs.length === 0 || refs.length > maxItems) return rejected();

  const allowed = new Set(allowedRefs);
  const known = refs.filter((ref): ref is string => typeof ref === 'string' && allowed.has(ref));
  if (known.length !== refs.length || new Set(known).size !== known.length) return rejected();
  return ok(known);
};

// Provisional lengths (block 3 contract).
const MAX_SUMMARY_LENGTH = 400;
const MAX_TITLE_LENGTH = 60;
const MAX_THEMES = 4;

/**
 * Ratings, rankings and links. A pattern list cannot catch every comparison between people:
 * to be tried with the real LLM in W12.
 */
const FORBIDDEN_TEXT = [
  /\d\s*\/\s*(?:5|10)(?!\d)/,
  /\b(?:\d+(?:[.,]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s+out\s+of\s+(?:5|five|10|ten)\b/i,
  /\b(?:better|worse|stronger|weaker|faster|slower)\s+than\s+(?:others|anyone|everyone|(?:the\s+)?(?:rest|peers|colleagues|teammates))\b/i,
  /\b(?:best|worst|top|weakest|strongest)\s+performer\b/i,
  /\b(?:ratings?|rated)\b/i,
  /\brank(?:s|ed|ing|ings)?\b/i,
  /https?:\/\/|\bwww\./i,
  // The reviewed person reads the summary: no single peer's answer is pointed out (FV-8).
  // The letter stays case-sensitive so that "helps a peer a lot" passes.
  /\b(?:[Pp][Ee][Ee][Rr]|[Rr][Ee][Vv][Ii][Ee][Ww][Ee][Rr])[Ss]?[\s\-–—_(["'“‘]+[ABC]\b/,
];

const rejectedText = <T>(): Result<T> => err('VALIDATION_ERROR', 'Rovo output rejected');

/** The value as a plain object holding exactly `keys`, or `undefined`. */
const withExactKeys = <K extends string>(
  value: unknown,
  keys: readonly K[],
): Record<K, unknown> | undefined => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const found = Object.keys(value);
  if (found.length !== keys.length || !keys.every((key) => found.includes(key))) return undefined;
  return value as Record<K, unknown>;
};

/** Why a text is not safe. Fixed tokens only: they are logged, the text never is. */
type TextProblem = 'NOT_TEXT' | 'TOO_LONG' | 'FORBIDDEN' | 'NAME';

const checkText = (
  value: unknown,
  maxLength: number,
  names: readonly string[],
): { readonly text: string } | { readonly problem: TextProblem } => {
  if (typeof value !== 'string') return { problem: 'NOT_TEXT' };
  const text = value.trim().normalize('NFC');
  if (text.length > maxLength) return { problem: 'TOO_LONG' };
  if (FORBIDDEN_TEXT.some((pattern) => pattern.test(text))) return { problem: 'FORBIDDEN' };
  return redactNames(text, names) === text ? { text } : { problem: 'NAME' };
};

/** The trimmed text, or `undefined` when it is not safe to store or show. May be empty. */
const safeText = (
  value: unknown,
  maxLength: number,
  names: readonly string[],
): string | undefined => {
  const checked = checkText(value, maxLength, names);
  return 'text' in checked ? checked.text : undefined;
};

/** The message names the field and the problem, so a rejection can be told apart in the logs. */
const rejectedField = <T>(field: string, problem: TextProblem | 'SHAPE'): Result<T> =>
  err('VALIDATION_ERROR', `Rovo output rejected: ${field} ${problem}`);

/** Only `{ strengths, whereToGrow }` passes. */
export const guardrailSummary = (
  raw: unknown,
  names: readonly string[],
): Result<Omit<SummaryDraft, 'context'>> => {
  const value = withExactKeys(parseJson(raw), ['strengths', 'whereToGrow']);
  if (!value) return rejectedField('summary', 'SHAPE');
  const strengths = checkText(value.strengths, MAX_SUMMARY_LENGTH, names);
  if (!('text' in strengths)) return rejectedField('strengths', strengths.problem);
  const whereToGrow = checkText(value.whereToGrow, MAX_SUMMARY_LENGTH, names);
  if (!('text' in whereToGrow)) return rejectedField('whereToGrow', whereToGrow.problem);
  if (!strengths.text) return rejectedField('strengths', 'NOT_TEXT');
  if (!whereToGrow.text) return rejectedField('whereToGrow', 'NOT_TEXT');
  return ok({ strengths: strengths.text, whereToGrow: whereToGrow.text });
};

/** Only `{ context }` passes. May be empty. */
export const guardrailContext = (raw: unknown, names: readonly string[]): Result<string> => {
  const value = withExactKeys(parseJson(raw), ['context']);
  if (!value) return rejectedField('context', 'SHAPE');
  const context = checkText(value.context, MAX_SUMMARY_LENGTH, names);
  return 'text' in context ? ok(context.text) : rejectedField('context', context.problem);
};

const toThemeDraft = (
  raw: unknown,
  allowed: ReadonlySet<string>,
  names: readonly string[],
): ThemeDraft | undefined => {
  const value = withExactKeys(raw, ['title', 'tone', 'refs']);
  if (!value) return undefined;
  const { tone, refs } = value;
  const title = safeText(value.title, MAX_TITLE_LENGTH, names);
  if (!title || (tone !== 'CONCERN' && tone !== 'STRENGTH')) return undefined;
  if (!Array.isArray(refs) || refs.length === 0) return undefined;
  const known = refs.filter((ref): ref is string => typeof ref === 'string' && allowed.has(ref));
  if (known.length !== refs.length || new Set(known).size !== known.length) return undefined;
  return { title, tone, refs: known };
};

/**
 * Only `{ themes: [{ title, tone, refs }] }` passes, and one bad theme rejects them all.
 * No themes is a valid answer. A reference may support more than one theme.
 */
export const guardrailThemes = (
  raw: unknown,
  allowedRefs: readonly string[],
  names: readonly string[],
): Result<readonly ThemeDraft[]> => {
  const value = withExactKeys(parseJson(raw), ['themes']);
  const themes = value?.themes;
  if (!Array.isArray(themes) || themes.length > MAX_THEMES) return rejectedText();
  const allowed = new Set(allowedRefs);
  const drafts = themes.flatMap((theme: unknown) => toThemeDraft(theme, allowed, names) ?? []);
  return drafts.length === themes.length ? ok(drafts) : rejectedText();
};
