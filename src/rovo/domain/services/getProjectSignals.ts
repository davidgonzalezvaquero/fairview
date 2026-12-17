import type { InsightViewer } from '../../../insight/domain/entities';
import type { CrossPeriodInput } from '../../../insight/domain/services/loadCrossPeriodContext';
import { ok } from '../../../shared/result';
import type {
  CrossPeriodInsightsView,
  ProjectHeatmapView,
  ProjectRowView,
  Result,
  ReviewInsightsView,
} from '../../../shared/types';
import type { ProjectSignalSummary, ProjectSignalsActionResponse } from '../entities';

/** The same reviews as general Insights by default. */
const RANGE = 'LAST_3_REVIEWS';

export interface ProjectSignalsDependencies {
  readonly crossPeriod: (input: CrossPeriodInput) => Promise<Result<CrossPeriodInsightsView>>;
  readonly insights: (input: {
    readonly reviewId: string;
    readonly viewer: InsightViewer;
  }) => Promise<Result<ReviewInsightsView>>;
  /** Closed reviews the viewer may see, newest first; used when the comparison has none. */
  readonly closedReviews: (
    viewer: InsightViewer,
  ) => Promise<Result<readonly { readonly reviewId: string; readonly reviewName: string }[]>>;
}

const isLower = (band: string | undefined): boolean =>
  band === 'CLEARLY_LOWER' || band === 'SLIGHTLY_LOWER';

const lowerCompetencies = (heatmap: ProjectHeatmapView, row: ProjectRowView): string[] =>
  heatmap.columns.flatMap((column, index) =>
    isLower(row.cells[index]?.band) ? [column.competency] : [],
  );

/** Oldest first: the comparison's reviews, or else up to 3 closed reviews the viewer sees. */
const reviewIdsToRead = async (
  viewer: InsightViewer,
  deps: ProjectSignalsDependencies,
): Promise<Result<{ readonly ids: readonly string[]; readonly periods: string }>> => {
  const compared = await deps.crossPeriod({ range: RANGE, viewer });
  if (!compared.ok) return compared;
  if (compared.value.reviews.length > 0) {
    return ok({
      ids: compared.value.reviews.map(({ reviewId }) => reviewId),
      periods: compared.value.periodsText,
    });
  }
  const closed = await deps.closedReviews(viewer);
  if (!closed.ok) return closed;
  const ids = closed.value
    .slice(0, 3)
    .map(({ reviewId }) => reviewId)
    .reverse();
  return ok({ ids, periods: '' });
};

/**
 * Projects of the recent closed reviews in the viewer's scope (D-22). Built from the
 * per-review heatmap, which already leaves out groups under 3 people; only names, competency
 * names, the signal kind and counts of reviews leave this function.
 */
export const getProjectSignals = async (
  viewer: InsightViewer,
  deps: ProjectSignalsDependencies,
): Promise<Result<ProjectSignalsActionResponse>> => {
  const reviews = await reviewIdsToRead(viewer, deps);
  if (!reviews.ok) return reviews;

  const byKey = new Map<string, ProjectSignalSummary>();
  // One review at a time: each read runs several queries (Forge SQL connection queue).
  for (const reviewId of reviews.value.ids) {
    const insights = await deps.insights({ reviewId, viewer });
    const heatmap = insights.ok ? insights.value.projects : undefined;
    if (!heatmap) continue;
    for (const row of heatmap.rows) {
      const previous = byKey.get(row.projectKey);
      const signal = row.signal?.kind ?? 'NONE';
      byKey.set(row.projectKey, {
        projectName: row.projectName,
        lowerCompetencies: lowerCompetencies(heatmap, row),
        latestSignal: signal,
        reviewsWithSignal: (previous?.reviewsWithSignal ?? 0) + (signal === 'NONE' ? 0 : 1),
        reviewsCompared: (previous?.reviewsCompared ?? 0) + 1,
      });
    }
  }

  const projects = [...byKey.values()].sort(
    (left, right) =>
      Number(right.reviewsWithSignal > 0) - Number(left.reviewsWithSignal > 0) ||
      left.projectName.localeCompare(right.projectName),
  );
  return ok({ periods: reviews.value.periods, projects });
};
