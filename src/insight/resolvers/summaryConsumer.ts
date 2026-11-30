import type { AsyncEvent } from '@forge/events';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logError } from '../../shared/logError';
import type { SummaryJob } from '../domain/ports';
import { generatePersonSummary } from '../domain/services/generatePersonSummary';
import { summaryDependencies } from './dependencies';
import { parsePayload } from './parsePayload';

/** Retries after the first attempt. The hourly sweep covers what still fails. */
const MAX_RETRIES = 2;

const attempt = async (job: SummaryJob): Promise<boolean> => {
  try {
    await runMigrations();
    return (await generatePersonSummary(job, summaryDependencies)) !== 'RETRY';
  } catch (error) {
    logError('summaryConsumer failed', error);
    return false;
  }
};

/**
 * Consumer of the summary queue, without user: returns no data. The event is not trusted:
 * only its two fields are read, and the use case checks status and eligibility again.
 * Throwing is how a retry is requested (contracts/spike-d16.md).
 */
export const handler = async (event: AsyncEvent): Promise<void> => {
  const job = parsePayload(event.body, ['reviewId', 'personKey']);
  if (!job) {
    console.error('summaryConsumer ignored an invalid event');
    return;
  }
  if (await attempt({ reviewId: job.reviewId, personKey: job.personKey })) return;

  if ((event.retryContext?.retryCount ?? 0) >= MAX_RETRIES) {
    console.error('summaryConsumer gave up after the retries');
    return;
  }
  // No review, person or cause in the message (D-03).
  throw new Error('Summary not generated, retry requested');
};
