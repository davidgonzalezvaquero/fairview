import type { Review, ReviewStatus } from '../../shared/types';

const STATUS_ORDER: Readonly<Record<ReviewStatus, number>> = {
  DRAFT: 0,
  OPEN: 1,
  CLOSED: 2,
};

/** Draft → Open → Closed; inside each group, newest period first. Pure: safe to share across entities. */
export const sortReviews = (reviews: readonly Review[]): readonly Review[] =>
  [...reviews].sort((left, right) => {
    const statusDiff = STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
    if (statusDiff !== 0) return statusDiff;
    return right.periodFrom.localeCompare(left.periodFrom);
  });
