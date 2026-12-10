import { ok } from '../../../shared/result';
import type { GetReviewSummariesRequest, Result } from '../../../shared/types';
import type { InsightViewer, ReviewSummariesView } from '../entities';
import { buildReviewCompetencyFacts } from './buildReviewCompetencyFacts';
import {
  findOrWriteInsightSentences,
  type InsightSentenceDependencies,
} from './findOrWriteInsightSentences';
import { getInsights } from './getInsights';
import type { InsightReadDependencies } from './loadInsightContext';

const hidden = (): Result<ReviewSummariesView> => ok({ hidden: true, sentences: {} });

/**
 * One sentence about `Self vs peers by competency`, only for a Closed review: the numbers of an
 * Open one change with every answer, and comparing readings could attribute them (D-03).
 * The facts come from the view the viewer already gets. When the LLM fails the answer is ok
 * with no sentences.
 */
export const getReviewSummaries = async (
  input: GetReviewSummariesRequest & { readonly viewer: InsightViewer },
  deps: InsightReadDependencies & InsightSentenceDependencies,
): Promise<Result<ReviewSummariesView>> => {
  const insights = await getInsights(input, deps);
  if (!insights.ok) return insights;
  const view = insights.value;
  if (view.status !== 'CLOSED' || view.aggregatesHidden) return hidden();
  const facts = buildReviewCompetencyFacts(view);
  if (!facts) return hidden();

  const written = await findOrWriteInsightSentences({ kind: 'REVIEW', facts }, deps);
  const competencies = written.competencies;
  return ok({ hidden: false, sentences: competencies ? { competencies } : {} });
};
