import type { PersonRatingRowView } from '@shared/types';
import { useMemo, useState } from 'react';

export type RatingsSortKey = 'name' | 'self' | 'peers' | 'gap' | 'evidence';
export type SortOrder = 'ASC' | 'DESC';

const numeric = (row: PersonRatingRowView, key: Exclude<RatingsSortKey, 'name'>): number | null => {
  if (key === 'self') return row.selfAverage;
  if (key === 'peers') return row.peersAverage;
  return key === 'gap' ? row.gap : row.evidencePercentage;
};

const compare = (a: PersonRatingRowView, b: PersonRatingRowView, key: RatingsSortKey): number => {
  if (key === 'name') return a.displayName.localeCompare(b.displayName);
  const left = numeric(a, key);
  const right = numeric(b, key);
  if (left === null || right === null) return 0;
  return left - right;
};

export interface RatingsTable {
  readonly rows: readonly PersonRatingRowView[];
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly sortKey: RatingsSortKey;
  readonly sortOrder: SortOrder;
  readonly sortBy: (key: RatingsSortKey, order: SortOrder) => void;
}

/**
 * View-only filtering and ordering of rows the backend already authorised. The default order is by
 * gap, highest self-rating first (Improvements v3, 04); rows without a value stay at the end.
 */
export const useRatingsTable = (people: readonly PersonRatingRowView[]): RatingsTable => {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: RatingsSortKey; order: SortOrder }>({
    key: 'gap',
    order: 'DESC',
  });

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = needle
      ? people.filter((person) => person.displayName.toLowerCase().includes(needle))
      : people;
    const { key, order } = sort;
    if (key === 'name' && order === 'ASC') return found;
    const sign = order === 'ASC' ? 1 : -1;
    const hasValue = (row: PersonRatingRowView): boolean =>
      key === 'name' || numeric(row, key) !== null;
    return [...found.filter(hasValue)]
      .sort((a, b) => sign * compare(a, b, key))
      .concat(found.filter((row) => !hasValue(row)));
  }, [people, query, sort]);

  return {
    rows,
    query,
    setQuery,
    sortKey: sort.key,
    sortOrder: sort.order,
    sortBy: (key, order) => setSort({ key, order }),
  };
};
