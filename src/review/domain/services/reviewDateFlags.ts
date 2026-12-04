import type { Review } from '../../../shared/types';

const utcDay = (value: string): string => new Date(value).toISOString().slice(0, 10);

export interface ReviewDateFlags {
  readonly launchesEarly: boolean;
  readonly closesEarly: boolean;
}

/**
 * Whether confirming the next transition now would be early (improvement proposals, block 04).
 * Days are compared in UTC, like the automatic close (D-02): a review stays answerable through
 * the whole `windowCloses` day, so closing on that day still cuts the window short.
 */
export const reviewDateFlags = (
  review: Pick<Review, 'status' | 'windowOpens' | 'windowCloses'>,
  now: string,
): ReviewDateFlags => {
  const today = utcDay(now);
  return {
    launchesEarly: review.status === 'DRAFT' && today < utcDay(review.windowOpens),
    closesEarly: review.status === 'OPEN' && today <= utcDay(review.windowCloses),
  };
};
