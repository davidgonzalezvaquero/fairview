import type {
  InsightDataReader,
  InsightReviewRepository,
  PersonKeyProvider,
  PersonSummaryRepository,
  SummaryJobQueue,
} from '../ports';
import { listPeerEligibleReviewees } from './listPeerEligibleReviewees';

/** One job per eligible person without a stored summary. Returns how many were queued. */
export const enqueueReviewSummaries = async (
  reviewId: string,
  dependencies: {
    readonly reviews: InsightReviewRepository;
    readonly data: InsightDataReader;
    readonly keys: PersonKeyProvider;
    readonly summaries: PersonSummaryRepository;
    readonly queue: SummaryJobQueue;
  },
): Promise<number> => {
  const review = await dependencies.reviews.getReview(reviewId);
  if (review?.status !== 'CLOSED') return 0;
  const { participants, assignments } = await dependencies.data.loadReviewData(reviewId);
  const eligible = listPeerEligibleReviewees(assignments);
  const done = new Set(await dependencies.summaries.listSummarizedAccountIds(reviewId));
  // The event carries no accountId (D-03).
  const jobs = participants
    .filter((p) => eligible.has(p.accountId) && !done.has(p.accountId))
    .map((p) => ({ reviewId, personKey: dependencies.keys.keyFor(reviewId, p.accountId) }));
  if (jobs.length > 0) await dependencies.queue.enqueue(jobs);
  return jobs.length;
};
