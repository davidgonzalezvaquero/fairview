import { Queue } from '@forge/events';
import type { SummaryJobQueue } from '../domain/ports';

/** Must match the `consumer` queue in manifest.yml. */
export const SUMMARY_QUEUE_KEY = 'fairview-summaries';
/** Maximum events of one `push`. */
const BATCH_SIZE = 50;
const CONCURRENCY_LIMIT = 2;

export const forgeSummaryJobQueue: SummaryJobQueue = {
  async enqueue(jobs): Promise<void> {
    if (jobs.length === 0) return;
    const queue = new Queue({ key: SUMMARY_QUEUE_KEY });
    for (let start = 0; start < jobs.length; start += BATCH_SIZE) {
      await queue.push(
        jobs.slice(start, start + BATCH_SIZE).map(({ reviewId, personKey }) => ({
          // Copied field by field: nothing else may travel in the event (D-03).
          body: { reviewId, personKey },
          concurrency: { key: SUMMARY_QUEUE_KEY, limit: CONCURRENCY_LIMIT },
        })),
      );
    }
  },
};
