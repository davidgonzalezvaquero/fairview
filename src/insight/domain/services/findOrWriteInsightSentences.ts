import type { InsightSentenceInput, InsightSentences } from '../entities';
import type { Clock, InsightSentenceRepository, InsightSentenceWriter } from '../ports';

/** Provisional (D-18, note of 2026-12-10): rows older than this are removed after each save. */
const KEEP_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface InsightSentenceDependencies {
  readonly sentenceWriter: InsightSentenceWriter;
  readonly sentences: InsightSentenceRepository;
  readonly clock: Clock;
}

const NO_SENTENCES: InsightSentences = {};

/**
 * The stored sentences of these figures, or one LLM call and a save. The key is the figures,
 * the kind and the prompt version only: nothing about the viewer. When the LLM fails nothing is
 * saved and no sentence comes back, so the next visit tries again.
 */
export const findOrWriteInsightSentences = async (
  input: InsightSentenceInput,
  deps: InsightSentenceDependencies,
): Promise<InsightSentences> => {
  const key = { ...input, version: deps.sentenceWriter.version };
  const stored = await deps.sentences.findSentences(key);
  if (stored) return stored;

  const written = await deps.sentenceWriter.write(input);
  if (!written.ok || Object.keys(written.value).length === 0) return NO_SENTENCES;

  const now = deps.clock.now();
  const keepAfter = new Date(Date.parse(now) - KEEP_DAYS * DAY_MS).toISOString();
  await deps.sentences.saveSentences(key, written.value, now, keepAfter);
  // A concurrent first visit may have stored first: everyone reads that one.
  return (await deps.sentences.findSentences(key)) ?? written.value;
};
