import type { ReviewStatus, ReviewSummaryView } from '@shared/types';
import {
  DEFAULT_SORT,
  REVIEW_SORT_KEYS,
  STATUS_ORDER,
  arrangeReviews,
  isReviewSortKey,
  type ReviewListOptions,
} from '../reviewList';

const review = (
  id: string,
  overrides: Partial<Omit<ReviewSummaryView, 'completion'>> & { percentage?: number | null } = {},
): ReviewSummaryView => {
  const { percentage = 50, ...rest } = overrides;
  return {
    id,
    name: id,
    status: 'OPEN',
    periodFrom: '2026-01-01',
    periodTo: '2026-06-30',
    windowOpens: '2026-07-01',
    windowCloses: '2026-07-31',
    teamIds: [],
    peopleCount: 5,
    completion: {
      submitted: 0,
      expected: 0,
      submittedSelf: 0,
      expectedSelf: 0,
      submittedPeers: 0,
      expectedPeers: 0,
      percentage,
    },
    ...rest,
  };
};

const options = (overrides: Partial<ReviewListOptions> = {}): ReviewListOptions => ({
  query: '',
  statuses: [],
  sort: DEFAULT_SORT,
  ...overrides,
});

const ids = (rows: readonly ReviewSummaryView[]): string[] => rows.map((row) => row.id);

describe('isReviewSortKey', () => {
  it.each(REVIEW_SORT_KEYS)('accepts %s', (key) => {
    expect(isReviewSortKey(key)).toBe(true);
  });

  it.each([['Name'], ['unknown'], [''], [null], [undefined], [1], [{}]])('rejects %p', (value) => {
    expect(isReviewSortKey(value)).toBe(false);
  });
});

describe('constants', () => {
  it('sorts by the newest period first by default', () => {
    expect(DEFAULT_SORT).toEqual({ key: 'period', order: 'DESC' });
  });

  it('lists the statuses in lifecycle order', () => {
    expect(STATUS_ORDER).toEqual(['DRAFT', 'OPEN', 'CLOSED']);
  });
});

describe('arrangeReviews filtering', () => {
  const rows = [
    review('a', { name: 'Annual Review', status: 'DRAFT' }),
    review('b', { name: 'Mid-year check', status: 'OPEN' }),
    review('c', { name: 'annual closing', status: 'CLOSED' }),
  ];

  it('returns every review for an empty query and no statuses', () => {
    expect(arrangeReviews(rows, options())).toHaveLength(3);
  });

  it('filters by name ignoring case', () => {
    expect(ids(arrangeReviews(rows, options({ query: 'ANNUAL' }))).sort()).toEqual(['a', 'c']);
  });

  it('ignores spaces around the query', () => {
    expect(ids(arrangeReviews(rows, options({ query: '  mid-year  ' })))).toEqual(['b']);
  });

  it('treats a whitespace-only query as no query', () => {
    expect(arrangeReviews(rows, options({ query: '   ' }))).toHaveLength(3);
  });

  it('returns nothing when no name matches', () => {
    expect(arrangeReviews(rows, options({ query: 'zzz' }))).toEqual([]);
  });

  it('filters by one or several statuses', () => {
    expect(ids(arrangeReviews(rows, options({ statuses: ['OPEN'] })))).toEqual(['b']);
    expect(ids(arrangeReviews(rows, options({ statuses: ['DRAFT', 'CLOSED'] }))).sort()).toEqual([
      'a',
      'c',
    ]);
  });

  it('combines the query and the statuses', () => {
    const result = arrangeReviews(rows, options({ query: 'annual', statuses: ['CLOSED'] }));
    expect(ids(result)).toEqual(['c']);
  });

  it('handles an empty list', () => {
    expect(arrangeReviews([], options())).toEqual([]);
  });

  it('does not change the list it receives', () => {
    const input = [review('x', { name: 'B' }), review('y', { name: 'A' })];
    arrangeReviews(input, options({ sort: { key: 'name', order: 'ASC' } }));
    expect(ids(input)).toEqual(['x', 'y']);
  });
});

describe('arrangeReviews sorting', () => {
  it('sorts by name in both directions', () => {
    const rows = [review('b', { name: 'Beta' }), review('a', { name: 'Alpha' })];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'name', order: 'ASC' } })))).toEqual([
      'a',
      'b',
    ]);
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'name', order: 'DESC' } })))).toEqual([
      'b',
      'a',
    ]);
  });

  it('sorts by status in lifecycle order, not alphabetically', () => {
    const status = (id: string, value: ReviewStatus) => review(id, { status: value });
    const rows = [status('closed', 'CLOSED'), status('draft', 'DRAFT'), status('open', 'OPEN')];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'status', order: 'ASC' } })))).toEqual([
      'draft',
      'open',
      'closed',
    ]);
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'status', order: 'DESC' } })))).toEqual([
      'closed',
      'open',
      'draft',
    ]);
  });

  it('sorts by the end of the period', () => {
    const rows = [
      review('late', { periodTo: '2027-06-30' }),
      review('early', { periodTo: '2026-06-30' }),
    ];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'period', order: 'ASC' } })))).toEqual([
      'early',
      'late',
    ]);
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'period', order: 'DESC' } })))).toEqual([
      'late',
      'early',
    ]);
  });

  it('breaks a period tie with its start', () => {
    const rows = [
      review('short', { periodFrom: '2026-04-01', periodTo: '2026-06-30' }),
      review('long', { periodFrom: '2026-01-01', periodTo: '2026-06-30' }),
    ];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'period', order: 'ASC' } })))).toEqual([
      'long',
      'short',
    ]);
  });

  it('sorts by number of people', () => {
    const rows = [review('many', { peopleCount: 10 }), review('few', { peopleCount: 0 })];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'people', order: 'ASC' } })))).toEqual([
      'few',
      'many',
    ]);
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'people', order: 'DESC' } })))).toEqual([
      'many',
      'few',
    ]);
  });

  it('sorts by completion percentage', () => {
    const rows = [
      review('half', { percentage: 50 }),
      review('zero', { percentage: 0 }),
      review('full', { percentage: 100 }),
    ];
    const completed = (order: 'ASC' | 'DESC') =>
      ids(arrangeReviews(rows, options({ sort: { key: 'completed', order } })));
    expect(completed('ASC')).toEqual(['zero', 'half', 'full']);
    expect(completed('DESC')).toEqual(['full', 'half', 'zero']);
  });

  it('keeps reviews with nothing to complete at the end in both directions', () => {
    const rows = [
      review('none', { percentage: null }),
      review('half', { percentage: 50 }),
      review('zero', { percentage: 0 }),
    ];
    const completed = (order: 'ASC' | 'DESC') =>
      ids(arrangeReviews(rows, options({ sort: { key: 'completed', order } })));
    expect(completed('ASC')).toEqual(['zero', 'half', 'none']);
    expect(completed('DESC')).toEqual(['half', 'zero', 'none']);
  });

  it('does not push null completion to the end when sorting by another column', () => {
    const rows = [review('b', { name: 'B', percentage: null }), review('a', { name: 'A' })];
    expect(ids(arrangeReviews(rows, options({ sort: { key: 'name', order: 'ASC' } })))).toEqual([
      'a',
      'b',
    ]);
  });
});

describe('arrangeReviews ties', () => {
  it('falls back to newest period, then status, then name', () => {
    const rows = [
      review('old', { periodTo: '2026-06-30', peopleCount: 3 }),
      review('new-open', { periodTo: '2027-06-30', peopleCount: 3, status: 'OPEN' }),
      review('new-draft', { periodTo: '2027-06-30', peopleCount: 3, status: 'DRAFT' }),
      review('new-open-a', {
        name: '0 first',
        periodTo: '2027-06-30',
        peopleCount: 3,
        status: 'OPEN',
      }),
    ];
    const result = arrangeReviews(rows, options({ sort: { key: 'people', order: 'ASC' } }));
    expect(ids(result)).toEqual(['new-draft', 'new-open-a', 'new-open', 'old']);
  });

  it('applies the same fallback whichever direction was chosen', () => {
    const rows = [review('a', { periodTo: '2026-06-30' }), review('b', { periodTo: '2027-06-30' })];
    const asc = ids(arrangeReviews(rows, options({ sort: { key: 'people', order: 'ASC' } })));
    const desc = ids(arrangeReviews(rows, options({ sort: { key: 'people', order: 'DESC' } })));
    expect(asc).toEqual(['b', 'a']);
    expect(desc).toEqual(['b', 'a']);
  });
});
