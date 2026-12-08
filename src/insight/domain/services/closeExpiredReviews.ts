import type { Clock, InsightReviewRepository } from '../ports';
import { closeReview } from './closeReview';

const utcDay = (value: string): string => new Date(value).toISOString().slice(0, 10);

/** Closes the open reviews whose last day (UTC) has passed (D-02). One failure stops nothing. */
export const closeExpiredReviews = async (dependencies: {
  readonly reviews: InsightReviewRepository;
  readonly clock: Clock;
}): Promise<{ readonly closedIds: readonly string[]; readonly failed: number }> => {
  // ALL: a sample Open review closes on its own after its window, like a real one (D-07).
  const today = utcDay(dependencies.clock.now());
  const closedIds: string[] = [];
  let failed = 0;
  for (const review of await dependencies.reviews.listReviewsByStatus('OPEN', { kind: 'ALL' })) {
    try {
      if (today <= utcDay(review.windowCloses)) continue;
      const closed = await closeReview({ reviewId: review.id }, dependencies);
      if (closed.ok) closedIds.push(review.id);
    } catch {
      // Counted for the trigger to report; the raw error may carry accountIds (D-03).
      failed += 1;
    }
  }
  return { closedIds, failed };
};
