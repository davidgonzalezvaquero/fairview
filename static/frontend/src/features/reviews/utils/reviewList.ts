import type { ReviewStatus, ReviewSummaryView } from '@shared/types';

export const REVIEW_SORT_KEYS = ['name', 'status', 'period', 'people', 'completed'] as const;
export type ReviewSortKey = (typeof REVIEW_SORT_KEYS)[number];
export type SortOrder = 'ASC' | 'DESC';

export const isReviewSortKey = (value: unknown): value is ReviewSortKey =>
  REVIEW_SORT_KEYS.some((key) => key === value);

export interface ReviewSort {
  readonly key: ReviewSortKey;
  readonly order: SortOrder;
}

export const DEFAULT_SORT: ReviewSort = { key: 'period', order: 'DESC' };

/** Lifecycle order, the one the `Status` filter lists (Improvements v2 §03). */
export const STATUS_ORDER: readonly ReviewStatus[] = ['DRAFT', 'OPEN', 'CLOSED'];

const byText = (a: string, b: string): number => a.localeCompare(b);

/** ISO dates, so text order is time order. The end of the period decides; its start breaks ties. */
const byPeriod = (a: ReviewSummaryView, b: ReviewSummaryView): number =>
  byText(a.periodTo, b.periodTo) || byText(a.periodFrom, b.periodFrom);

const byStatus = (a: ReviewSummaryView, b: ReviewSummaryView): number =>
  STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);

const COMPARE: Record<ReviewSortKey, (a: ReviewSummaryView, b: ReviewSummaryView) => number> = {
  name: (a, b) => byText(a.name, b.name),
  status: byStatus,
  period: byPeriod,
  people: (a, b) => a.peopleCount - b.peopleCount,
  completed: (a, b) => (a.completion.percentage ?? 0) - (b.completion.percentage ?? 0),
};

/** Ties of any column fall back to the default order: newest period, then status, then name. */
const byDefault = (a: ReviewSummaryView, b: ReviewSummaryView): number =>
  byPeriod(b, a) || byStatus(a, b) || byText(a.name, b.name);

export interface ReviewListOptions {
  readonly query: string;
  /** Empty means every status. */
  readonly statuses: readonly ReviewStatus[];
  readonly sort: ReviewSort;
}

/** View-only filtering and ordering of the rows the resolver already authorised. */
export const arrangeReviews = (
  reviews: readonly ReviewSummaryView[],
  { query, statuses, sort }: ReviewListOptions,
): readonly ReviewSummaryView[] => {
  const needle = query.trim().toLowerCase();
  const sign = sort.order === 'ASC' ? 1 : -1;
  // A review with nothing to complete yet stays at the end in both directions.
  const isEmpty = (review: ReviewSummaryView): number =>
    Number(sort.key === 'completed' && review.completion.percentage === null);
  return reviews
    .filter((review) => review.name.toLowerCase().includes(needle))
    .filter((review) => statuses.length === 0 || statuses.includes(review.status))
    .sort((a, b) => isEmpty(a) - isEmpty(b) || sign * COMPARE[sort.key](a, b) || byDefault(a, b));
};
