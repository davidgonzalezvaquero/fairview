import type { InsightSentences } from '../domain/entities';

/** Validation of the sentences JSON read back from SQL. Anything unexpected reads as absent. */
export const parseStoredSentences = (text: string): InsightSentences | null => {
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length === 0) return null;
  const sentences: Record<string, string> = {};
  for (const [key, sentence] of entries) {
    if (typeof sentence !== 'string') return null;
    sentences[key] = sentence;
  }
  return sentences;
};
