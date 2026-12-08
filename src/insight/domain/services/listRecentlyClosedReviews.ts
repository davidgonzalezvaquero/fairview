import type { Clock, InsightReviewRepository } from '../ports';

// Provisional technical limit that bounds the cost of the retry sweep (block3.md).
const SWEEP_WINDOW_MS = 24 * 60 * 60 * 1000;

/** ids of the reviews closed in the last 24 hours, for the hourly summary sweep. */
export const listRecentlyClosedReviews = async (dependencies: {
  readonly reviews: InsightReviewRepository;
  readonly clock: Clock;
}): Promise<readonly string[]> => {
  // ALL: the summary sweep must also cover the sample Closed review (D-07).
  const since = Date.parse(dependencies.clock.now()) - SWEEP_WINDOW_MS;
  const closed = await dependencies.reviews.listReviewsByStatus('CLOSED', { kind: 'ALL' });
  return closed
    .filter((review) => review.closedAt !== undefined && Date.parse(review.closedAt) >= since)
    .map((review) => review.id);
};
