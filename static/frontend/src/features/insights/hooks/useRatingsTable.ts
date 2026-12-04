import type { PersonRatingRowView } from '@shared/types';
import { useMemo, useState } from 'react';

export type RatingsSortKey = 'name' | 'self' | 'peers' | 'gap' | 'evidence';
export type SortDirection = 'asc' | 'desc';

export const SORT_LABELS: Readonly<Record<RatingsSortKey, string>> = {
  name: 'User',
  self: 'Self',
  peers: 'Peers avg',
  gap: 'Gap',
  evidence: 'Evidence',
};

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
  readonly setSortKey: (key: RatingsSortKey) => void;
  readonly direction: SortDirection;
  readonly toggleDirection: () => void;
}

/**
 * View-only filtering and ordering of rows the backend already authorised. The default order is
 * the backend's alphabetical one; rows without a value stay at the end.
 */
export const useRatingsTable = (people: readonly PersonRatingRowView[]): RatingsTable => {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<RatingsSortKey>('name');
  const [direction, setDirection] = useState<SortDirection>('asc');

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = needle
      ? people.filter((person) => person.displayName.toLowerCase().includes(needle))
      : people;
    const sign = direction === 'asc' ? 1 : -1;
    const withValue = (row: PersonRatingRowView): boolean =>
      sortKey === 'name' || numeric(row, sortKey) !== null;
    const sortable = found.filter(withValue);
    const empty = found.filter((row) => !withValue(row));
    if (sortKey === 'name' && direction === 'asc') return found;
    return [...sortable].sort((a, b) => sign * compare(a, b, sortKey)).concat(empty);
  }, [people, query, sortKey, direction]);

  return {
    rows,
    query,
    setQuery,
    sortKey,
    setSortKey,
    direction,
    toggleDirection: () => setDirection((current) => (current === 'asc' ? 'desc' : 'asc')),
  };
};
