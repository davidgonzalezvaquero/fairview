import { err, ok } from '../../../shared/result';
import type { GetInsightsRequest, Result } from '../../../shared/types';
import type { InsightViewer, ReviewInsightsView } from '../entities';
import { aggregateReview } from './aggregateReview';
import { buildCalibration } from './buildCalibration';
import { buildCompetencyPairs } from './buildCompetencyPairs';
import { buildHeatmap } from './buildThemesAndHeatmap';
import { loadInsightContext, type InsightReadDependencies } from './loadInsightContext';
import { restrictInsightData, selectInsightPeople } from './selectInsightPeople';

/**
 * Insights of one launched review for a viewer, limited to their scope and filters. Peer data
 * is aggregated only above the anonymity threshold; nothing identifies a reviewer (D-03).
 */
export const getInsights = async (
  input: GetInsightsRequest & { readonly viewer: InsightViewer },
  dependencies: InsightReadDependencies,
): Promise<Result<ReviewInsightsView>> => {
  const loaded = await loadInsightContext(input, dependencies);
  if (!loaded.ok) return loaded;
  const { review, data } = loaded.value;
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
  const { personIds, teamNames, projects, filters } = selection.value;

  const [names, avatarUrls] = await Promise.all([
    dependencies.names.listDisplayNames(review.id),
    dependencies.avatars?.listAvatarUrls(review.id),
  ]);
  if (!personIds.every((id) => names.get(id)?.trim())) {
    return err('INTERNAL_ERROR', 'Unable to load participant names');
  }
  const aggregated = aggregateReview({
    data,
    personIds,
    names,
    avatarUrls,
    teamNames,
    personKeys: new Map(personIds.map((id) => [id, dependencies.keys.keyFor(review.id, id)])),
  });
  if (!aggregated.ok) return aggregated;
  const aggregates = aggregated.value;
  const visible = !aggregates.aggregatesHidden;
  const questions = visible ? await dependencies.reviews.listQuestions(review.id) : [];
  const selectedData = restrictInsightData(data, personIds);

  return ok({
    reviewId: review.id,
    reviewName: review.name,
    status: review.status,
    periodFrom: review.periodFrom,
    periodTo: review.periodTo,
    windowOpens: review.windowOpens,
    windowCloses: review.windowCloses,
    filters,
    ...aggregates,
    competencies: visible
      ? buildCompetencyPairs({ data: selectedData, personIds, questions })
      : undefined,
    projects:
      visible && projects
        ? buildHeatmap({
            data: selectedData,
            // The viewer's scope, without team or project filters (R3).
            reference: restrictInsightData(
              data,
              loaded.value.participants.map((p) => p.accountId),
            ),
            questions,
            projects,
          })
        : undefined,
    // HR admin only, and always over the whole review: filters never apply (D-14).
    // Closed only: comparing two readings of an Open review could attribute peer answers (D-03).
    calibration:
      visible && input.viewer.isHrAdmin && review.status === 'CLOSED'
        ? buildCalibration({ data, teamNames })
        : undefined,
  });
};
