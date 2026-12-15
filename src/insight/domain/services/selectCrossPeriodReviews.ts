import type { CrossPeriodRange, IsoDateTime, Review } from '../../../shared/types';

const LATEST_REVIEWS = 3;
const YEARS_BACK = 2;

/** `YYYY-MM-DD`, so dates and datetimes compare the same way. */
const dayOf = (value: IsoDateTime): string => value.slice(0, 10);

const yearsBefore = (now: IsoDateTime, years: number): string => {
  const day = dayOf(now);
  return `${Number(day.slice(0, 4)) - years}${day.slice(4)}`;
};

const oldestFirst = (left: Review, right: Review): number =>
  left.periodTo.localeCompare(right.periodTo) ||
  left.periodFrom.localeCompare(right.periodFrom) ||
  (left.closedAt ?? '').localeCompare(right.closedAt ?? '') ||
  left.id.localeCompare(right.id);

/** The reviews of the range, oldest first (D-18). Each CLOSED review is one period. */
export const selectCrossPeriodReviews = (
  reviews: readonly Review[],
  range: CrossPeriodRange,
  now: IsoDateTime,
): readonly Review[] => {
  const closed = reviews.filter((review) => review.status === 'CLOSED').sort(oldestFirst);
  if (range === 'LAST_3_REVIEWS') return closed.slice(-LATEST_REVIEWS);
  const since = yearsBefore(now, YEARS_BACK);
  return closed.filter((review) => dayOf(review.periodTo) >= since);
};
