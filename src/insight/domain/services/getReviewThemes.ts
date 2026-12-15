import { err, ok } from '../../../shared/result';
import type { GetReviewThemesRequest, Result } from '../../../shared/types';
import type { InsightViewer, ReviewThemesView } from '../entities';
import { buildThemes } from './buildThemesAndHeatmap';
import {
  findOrGenerateReviewThemes,
  type ReviewThemeGenerationDependencies,
} from './findOrGenerateReviewThemes';
import { listPeerComments } from './listPeerComments';
import { loadInsightContext, type InsightReadDependencies } from './loadInsightContext';
import { selectInsightPeople } from './selectInsightPeople';
import { MIN_PEOPLE } from '../thresholds';

const hidden = (): Result<ReviewThemesView> => ok({ hidden: true, themes: [] });

const unavailable = (): Result<ReviewThemesView> => err('INTERNAL_ERROR', 'Unable to load themes');

export type ReviewThemeDependencies = InsightReadDependencies & ReviewThemeGenerationDependencies;

/**
 * Only for a Closed review: the comments of an Open one still change. The themes are found
 * once for the whole review and stored; filters only count the mentions in scope, so they
 * never call the LLM (D-16).
 */
export const getReviewThemes = async (
  input: GetReviewThemesRequest & { readonly viewer: InsightViewer },
  dependencies: ReviewThemeDependencies,
): Promise<Result<ReviewThemesView>> => {
  const loaded = await loadInsightContext(input, dependencies);
  if (!loaded.ok) return loaded;
  const { review, data } = loaded.value;
  if (review.status !== 'CLOSED') return hidden();
  const selection = await selectInsightPeople(
    {
      teamId: input.teamId,
      projectKey: input.projectKey,
      actorAccountId: input.viewer.actorAccountId,
    },
    loaded.value,
    dependencies,
  );
  if (!selection.ok) return selection;
  const { personIds, teamNames, projects } = selection.value;

  const questions = await dependencies.reviews.listQuestions(review.id);
  const inScope = new Set(
    personIds.filter((id) => listPeerComments(data, questions, id).length > 0),
  );
  if (inScope.size < MIN_PEOPLE) return hidden();

  const stored = await findOrGenerateReviewThemes({ review, data, questions }, dependencies);
  if (!stored.ok) return unavailable();

  const teamOf = new Map(data.participants.map((p) => [p.accountId, p.teamId]));
  const refs = new Map<string, { revieweeId: string; teamId: string }>();
  for (const [ref, revieweeId] of stored.value.revieweeByRef) {
    if (inScope.has(revieweeId))
      refs.set(ref, { revieweeId, teamId: teamOf.get(revieweeId) ?? '' });
  }

  return ok({
    hidden: false,
    themes: buildThemes({
      drafts: stored.value.drafts,
      refs,
      teamNames,
      projects: projects ?? [],
    }),
  });
};
