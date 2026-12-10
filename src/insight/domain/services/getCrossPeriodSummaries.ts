import { ok } from '../../../shared/result';
import type { CrossPeriodSentenceKey, Result } from '../../../shared/types';
import type { CrossPeriodSummariesView } from '../entities';
import { buildAcrossReviewsFacts } from './buildAcrossReviewsFacts';
import {
  findOrWriteInsightSentences,
  type InsightSentenceDependencies,
} from './findOrWriteInsightSentences';
import { getCrossPeriodInsights } from './getCrossPeriodInsights';
import type { CrossPeriodDependencies, CrossPeriodInput } from './loadCrossPeriodContext';

const KEYS: readonly CrossPeriodSentenceKey[] = [
  'peerAverage',
  'ratingsWithEvidence',
  'completion',
  'selfPeersGap',
  'competencies',
  'evidence',
];

/**
 * Sentences about the comparison the viewer already sees (D-18, note of 2026-12-10). The facts
 * come from that same view, so permissions, scope and the 3-people rule apply before the LLM.
 * When the LLM fails the answer is ok with no sentences.
 */
export const getCrossPeriodSummaries = async (
  input: CrossPeriodInput,
  deps: CrossPeriodDependencies & InsightSentenceDependencies,
): Promise<Result<CrossPeriodSummariesView>> => {
  const insights = await getCrossPeriodInsights(input, deps);
  if (!insights.ok) return insights;
  const facts = buildAcrossReviewsFacts(insights.value);
  if (!facts) return ok({ hidden: true, sentences: {} });

  const written = await findOrWriteInsightSentences({ kind: 'ACROSS_REVIEWS', facts }, deps);
  const sentences: Partial<Record<CrossPeriodSentenceKey, string>> = {};
  for (const key of KEYS) {
    const sentence = written[key];
    if (sentence) sentences[key] = sentence;
  }
  return ok({ hidden: false, sentences });
};
