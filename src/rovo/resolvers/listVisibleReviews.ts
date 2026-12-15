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
 * decided by the same rule as the UI. Somebody without any is rejected. Sample reviews
 * (D-07) are excluded: the Rovo agent never reads them.
 */
export const listVisibleReviews = async (
  viewer: InsightViewer,
  dependencies: Pick<InsightReadDependencies, 'reviews' | 'data'>,
): Promise<Result<readonly InsightContext[]>> => {
  const [open, closed] = await Promise.all([
    dependencies.reviews.listReviewsByStatus('OPEN', { kind: 'NONE' }),
    dependencies.reviews.listReviewsByStatus('CLOSED', { kind: 'NONE' }),
  ]);
  // One review at a time: each load runs several queries, and loading every review in parallel
  // exceeds Forge SQL's connection queue (docs/ARCHITECTURE.md, "Queries per invocation").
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
