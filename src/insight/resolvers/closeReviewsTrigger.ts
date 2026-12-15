import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logError } from '../../shared/logError';
import { closeExpiredReviews } from '../domain/services/closeExpiredReviews';
import { enqueueReviewSummaries } from '../domain/services/enqueueReviewSummaries';
import { listRecentlyClosedReviews } from '../domain/services/listRecentlyClosedReviews';
import { closeDependencies, enqueueDependencies } from './dependencies';

interface ScheduledResponse {
  readonly statusCode: 204 | 500;
}

/**
 * Hourly `scheduledTrigger`, without user: closes the expired reviews (D-02) and queues the
 * missing summaries of the reviews closed in the last 24 hours. Returns no data.
 */
export const handler = async (): Promise<ScheduledResponse> => {
  try {
    await runMigrations();
    const { closedIds, failed } = await closeExpiredReviews(closeDependencies);
    let failures = failed;
    if (failed > 0) console.error('closeReviewsTrigger could not close reviews', failed);

    const recent = await listRecentlyClosedReviews(closeDependencies);
    for (const reviewId of new Set([...closedIds, ...recent])) {
      try {
        await enqueueReviewSummaries(reviewId, enqueueDependencies);
      } catch (error) {
        failures += 1;
        logError('closeReviewsTrigger summary queueing failed', error);
      }
    }
    return { statusCode: failures > 0 ? 500 : 204 };
  } catch (error) {
    logError('closeReviewsTrigger failed', error);
    return { statusCode: 500 };
  }
};
