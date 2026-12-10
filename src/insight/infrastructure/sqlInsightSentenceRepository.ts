import { sql, type UpdateQueryResponse } from '@forge/sql';
import { createHash } from 'node:crypto';
import type { InsightSentenceKey, InsightSentenceRepository } from '../domain/ports';
import { parseStoredSentences } from './storedSentencesJson';

interface SentencesRow {
  readonly sentences: string;
}

const SELECT_SENTENCES = `SELECT sentences FROM insight_sentences WHERE cache_key = ? LIMIT 1`;
/** The no-op update keeps the first stored sentences without hiding other errors. */
const INSERT_SENTENCES = `INSERT INTO insight_sentences (cache_key, kind, sentences, generated_at)
  VALUES (?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE cache_key = cache_key`;
const REMOVE_EXPIRED = `DELETE FROM insight_sentences WHERE generated_at < ?`;

/** JSON with object keys in alphabetical order, so the same figures always give the same text. */
const stableJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const body = Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([name, item]) => `${JSON.stringify(name)}:${stableJson(item)}`);
    return `{${body.join(',')}}`;
  }
  return JSON.stringify(value);
};

/**
 * Hash of the kind, the prompt version and the aggregated facts. Nothing about the viewer, the
 * review or the people goes in, so two viewers with the same figures share a row (D-03).
 */
const hashOf = (key: InsightSentenceKey): string =>
  createHash('sha256')
    .update(stableJson({ kind: key.kind, version: key.version, facts: key.facts }))
    .digest('hex');

export const sqlInsightSentenceRepository: InsightSentenceRepository = {
  async findSentences(key) {
    const result = await sql
      .prepare<SentencesRow>(SELECT_SENTENCES)
      .bindParams(hashOf(key))
      .execute();
    const row = result.rows[0];
    return row ? parseStoredSentences(row.sentences) : null;
  },

  async saveSentences(key, sentences, generatedAt, keepAfter): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(INSERT_SENTENCES)
      .bindParams(hashOf(key), key.kind, JSON.stringify(sentences), generatedAt)
      .execute();
    // One statement for every expired row of every kind, never one query per row.
    await sql.prepare<UpdateQueryResponse>(REMOVE_EXPIRED).bindParams(keepAfter).execute();
  },
};
