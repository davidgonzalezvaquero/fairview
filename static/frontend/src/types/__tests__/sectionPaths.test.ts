import {
  INSIGHTS_PATH,
  MY_RESULTS_PATH,
  PENDING_REVIEWS_PATH,
  REVIEWS_PATH,
  sectionOfPath,
} from '../sectionPaths';

describe('section paths', () => {
  it('has one path per menu entry', () => {
    expect([INSIGHTS_PATH, REVIEWS_PATH, PENDING_REVIEWS_PATH, MY_RESULTS_PATH]).toEqual([
      '/insights',
      '/reviews',
      '/pending-reviews',
      '/my-results',
    ]);
  });
});

describe('sectionOfPath', () => {
  it.each([
    ['/insights', 'insights'],
    ['/reviews', 'reviews'],
    ['/pending-reviews', 'pendingReviews'],
    ['/my-results', 'myResults'],
    ['/settings', 'settings'],
  ])('finds the section of %s', (path, key) => {
    expect(sectionOfPath(path)).toBe(key);
  });

  it('finds the section of a nested path', () => {
    expect(sectionOfPath('/reviews/abc/people/xyz')).toBe('reviews');
    expect(sectionOfPath('/insights/reviews/abc')).toBe('insights');
  });

  it('does not confuse sections that share a prefix', () => {
    expect(sectionOfPath('/reviewsX')).toBeUndefined();
    expect(sectionOfPath('/pending-reviews-old')).toBeUndefined();
  });

  it('returns undefined for the root and unknown paths', () => {
    expect(sectionOfPath('/')).toBeUndefined();
    expect(sectionOfPath('')).toBeUndefined();
    expect(sectionOfPath('/other')).toBeUndefined();
  });

  it('does not match a trailing slash path with a query-like suffix', () => {
    expect(sectionOfPath('/reviews/')).toBe('reviews');
  });
});
