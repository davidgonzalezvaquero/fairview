import type { ReviewStatus } from '@shared/types';
import { useCallback, useState } from 'react';
import { DEFAULT_SORT, isReviewSortKey, type ReviewSort } from '../utils/reviewList';

const STORAGE_KEY = 'fairview:sort:reviews';

/** The stored value comes from localStorage: check its shape before trusting it. */
const isSort = (value: unknown): value is ReviewSort =>
  typeof value === 'object' &&
  value !== null &&
  'key' in value &&
  isReviewSortKey(value.key) &&
  'order' in value &&
  (value.order === 'ASC' || value.order === 'DESC');

const readSort = (): ReviewSort => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return isSort(stored) ? stored : DEFAULT_SORT;
  } catch {
    // Storage can be blocked inside the iframe; the list then just forgets.
    return DEFAULT_SORT;
  }
};

export interface ReviewListState {
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly statuses: readonly ReviewStatus[];
  readonly setStatuses: (statuses: readonly ReviewStatus[]) => void;
  readonly sort: ReviewSort;
  /** Remembered in this browser (localStorage, not per user). */
  readonly setSort: (sort: ReviewSort) => void;
  readonly isFiltered: boolean;
  readonly clearFilters: () => void;
}

export const useReviewList = (): ReviewListState => {
  const [query, setQuery] = useState('');
  const [statuses, setStatuses] = useState<readonly ReviewStatus[]>([]);
  const [sort, setSortState] = useState<ReviewSort>(readSort);

  const setSort = useCallback((next: ReviewSort): void => {
    setSortState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignored: see readSort.
    }
  }, []);

  const clearFilters = useCallback((): void => {
    setQuery('');
    setStatuses([]);
  }, []);

  const isFiltered = query.trim() !== '' || statuses.length > 0;

  return { query, setQuery, statuses, setStatuses, sort, setSort, isFiltered, clearFilters };
};
