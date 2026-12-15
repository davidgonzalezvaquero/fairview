import type { InsightViewer, Review } from '../entities';

const dayOf = (value: string): string => value.slice(0, 10);

/**
 * A sample review that was created Closed. Its window opened before its period ended: the Open
 * sample of the same set opens the day its period ends (`buildSampleReviews`). Closing is the
 * only thing that changes in the Open one, so it stays apart even after it closes by itself
 * (D-07 point 14). Uses columns that already exist; no flag has to be kept in step.
 */
export const isBornClosedSample = (review: Review): boolean =>
  review.isSample === true && dayOf(review.windowOpens) < dayOf(review.periodTo);

/**
 * Whether a CLOSED review enters `Insights across reviews` for this viewer. Real reviews
 * always do; samples only for HR admins and only those that were created Closed. Scope and
 * the rest of the filters come after (defence in depth: a manager never receives a sample
 * even if the repository returns one).
 */
export const countsInGeneralInsights = (review: Review, viewer: InsightViewer): boolean =>
  review.status === 'CLOSED' &&
  (review.isSample !== true || (viewer.isHrAdmin && isBornClosedSample(review)));
