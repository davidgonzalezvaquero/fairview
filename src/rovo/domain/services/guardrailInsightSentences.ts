import type { InsightSentenceInput, InsightSentences } from '../../../insight/domain/entities';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';

const MAX_LENGTH = 160;
const MAX_SENTENCES = 2;

const rejected = (): Result<InsightSentences> => err('VALIDATION_ERROR', 'Rovo output rejected');

const ACROSS_KEYS = [
  'peerAverage',
  'ratingsWithEvidence',
  'completion',
  'selfPeersGap',
  'competencies',
  'evidence',
] as const;

/** Keys that must have a sentence: the ones whose figures were sent. The others must be empty. */
const requiredKeys = (input: InsightSentenceInput): readonly string[] => {
  if (input.kind === 'REVIEW') return ['competencies'];
  const { facts } = input;
  return [
    ...(facts.peerAverage ? ['peerAverage'] : []),
    ...(facts.ratingsWithEvidence ? ['ratingsWithEvidence', 'evidence'] : []),
    ...(facts.completion ? ['completion'] : []),
    ...(facts.selfPeersGap ? ['selfPeersGap'] : []),
    ...(facts.competencies ? ['competencies'] : []),
  ];
};

const expectedKeys = (input: InsightSentenceInput): readonly string[] =>
  input.kind === 'REVIEW' ? ['competencies'] : ACROSS_KEYS;

const NUMBER = /\d+(?:[.,]\d+)?/g;

const canonical = (token: string): string => String(Number(token.replace(',', '.')));

/** Every number the LLM may write, with and without sign, and the digits of labels and names. */
const allowedNumbers = (facts: unknown): ReadonlySet<string> => {
  const allowed = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value === 'number') {
      allowed.add(canonical(String(Math.abs(value))));
    } else if (typeof value === 'string') {
      for (const token of value.match(NUMBER) ?? []) allowed.add(canonical(token));
    } else if (Array.isArray(value)) {
      // A list of names counts as a number too: "2 competencies went down".
      allowed.add(String(value.length));
      value.forEach(visit);
    } else if (typeof value === 'object' && value !== null) {
      Object.values(value).forEach(visit);
    }
  };
  visit(facts);
  return allowed;
};

// `one` is left out: "one of the competencies" is wording, not a figure, and rejecting it would
// drop every sentence of the screen (all or nothing).
const WORD_NUMBERS: Readonly<Record<string, string>> = {
  zero: '0',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  hundred: '100',
};

const WORD_NUMBER = new RegExp(`\\b(?:${Object.keys(WORD_NUMBERS).join('|')})\\b`, 'g');

const numbersIn = (text: string): readonly string[] => [
  ...(text.match(NUMBER) ?? []).map(canonical),
  ...(text.toLowerCase().match(WORD_NUMBER) ?? []).map((word) => WORD_NUMBERS[word] ?? word),
];

/**
 * Links, labels of reviewers, rankings and judgements of people. `rating` is allowed here: it is
 * the normal word of these captions. A pattern list cannot catch every comparison between
 * people: no name is ever sent, and the figures are aggregates.
 */
const FORBIDDEN_TEXT = [
  /https?:\/\/|\bwww\.|\S+@\S+\.\S+/i,
  /\b(?:[Pp][Ee][Ee][Rr]|[Rr][Ee][Vv][Ii][Ee][Ww][Ee][Rr])[Ss]?[\s\-–—_(["'“‘]+[ABC]\b/,
  /\brank\w*/i,
  /\b(?:best|worst|top|weakest|strongest)\s+performers?\b/i,
  /\b(?:better|worse|stronger|weaker|faster|slower)\s+than\s+(?:others|anyone|everyone|(?:the\s+)?(?:rest|peers|colleagues|teammates))\b/i,
  /\d\s*\/\s*(?:5|10)(?!\d)/,
  /\bout\s+of\s+(?:5|five|10|ten)\b/i,
  /\b(?:underperform\w*|poor\w*|excellent|blame\w*|lazy|weak\w*)\b/i,
  /\b(?:employees?|persons?|individuals?|he|she)\b/i,
  /[\r\n]/,
];

const sentenceCount = (text: string): number =>
  text.split(/(?<=[.!?])\s+/).filter((part) => part.trim() !== '').length;

const isValidSentence = (text: string, allowed: ReadonlySet<string>): boolean =>
  text.length <= MAX_LENGTH &&
  sentenceCount(text) <= MAX_SENTENCES &&
  !FORBIDDEN_TEXT.some((pattern) => pattern.test(text)) &&
  numbersIn(text).every((number) => allowed.has(number));

/**
 * The LLM output is untrusted. Exactly the expected keys, all strings; a sentence for every
 * figure sent and none for the rest; short, with only numbers from the facts and no judgement
 * of people. All or nothing: one bad sentence rejects the set and nothing is stored.
 */
export const guardrailInsightSentences = (
  raw: unknown,
  input: InsightSentenceInput,
): Result<InsightSentences> => {
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw) as unknown;
    } catch {
      return rejected();
    }
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return rejected();
  const record = value as Readonly<Record<string, unknown>>;
  const expected = expectedKeys(input);
  const keys = Object.keys(record);
  if (keys.length !== expected.length || !expected.every((key) => key in record)) return rejected();

  const required = new Set(requiredKeys(input));
  const allowed = allowedNumbers(input.facts);
  const sentences: Record<string, string> = {};
  for (const key of expected) {
    const text = record[key];
    if (typeof text !== 'string') return rejected();
    const normalized = text.normalize('NFC').trim();
    if (!required.has(key)) {
      if (normalized !== '') return rejected();
      continue;
    }
    if (normalized === '' || !isValidSentence(normalized, allowed)) return rejected();
    sentences[key] = normalized;
  }
  return ok(sentences);
};
