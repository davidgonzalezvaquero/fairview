import type { InsightViewer } from '../../insight/domain/entities';
import {
  loadInsightContext,
  type InsightContext,
  type InsightReadDependencies,
} from '../../insight/domain/services/loadInsightContext';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';

/**
 * The Open and Closed reviews the viewer may see, each with the participants in their scope,
 * decided by the same rule as the UI. Somebody without any is rejected. Sample reviews (D-07)
 * count for HR admins, as in the UI; managers only get real reviews.
 */
export const listVisibleReviews = async (
  viewer: InsightViewer,
  dependencies: Pick<InsightReadDependencies, 'reviews' | 'data'>,
): Promise<Result<readonly InsightContext[]>> => {
  // As the UI: HR admins see sample reviews, nobody else asks SQL for them.
  const samples = viewer.isHrAdmin ? ({ kind: 'ALL' } as const) : ({ kind: 'NONE' } as const);
  const [open, closed] = await Promise.all([
    dependencies.reviews.listReviewsByStatus('OPEN', samples),
    dependencies.reviews.listReviewsByStatus('CLOSED', samples),
  ]);
  // One review at a time: each load runs several queries, and loading every review in parallel
  // exceeds Forge SQL's connection queue.
  const loaded: InsightContext[] = [];
  for (const review of [...open, ...closed]) {
    const result = await loadInsightContext({ reviewId: review.id, viewer }, dependencies);
    if (result.ok) loaded.push(result.value);
  }
  const visible = loaded.sort((left, right) => left.review.name.localeCompare(right.review.name));
  if (visible.length > 0) return ok(visible);
  return viewer.isHrAdmin
    ? err('NOT_FOUND', 'No review found')
    : err('FORBIDDEN', 'You do not have access to these insights');
};
