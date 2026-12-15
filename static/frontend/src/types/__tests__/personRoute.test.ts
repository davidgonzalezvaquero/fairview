import { parsePersonRoute, toPersonPath } from '../personRoute';

const at = (pathname: string, search = '') => ({ pathname, search });

describe('toPersonPath', () => {
  it('builds the Reviews path without a query', () => {
    expect(toPersonPath({ base: 'reviews', reviewId: 'r1', personKey: 'p1' })).toBe(
      '/reviews/r1/people/p1',
    );
  });

  it('builds the Insights path', () => {
    expect(toPersonPath({ base: 'insights', reviewId: 'r1', personKey: 'p1' })).toBe(
      '/insights/reviews/r1/people/p1',
    );
  });

  it('adds the team and project filters when present', () => {
    expect(
      toPersonPath({
        base: 'insights',
        reviewId: 'r1',
        personKey: 'p1',
        teamId: 't1',
        projectKey: 'PRJ',
      }),
    ).toBe('/insights/reviews/r1/people/p1?team=t1&project=PRJ');
  });

  it('leaves out empty or missing filters', () => {
    expect(
      toPersonPath({
        base: 'reviews',
        reviewId: 'r1',
        personKey: 'p1',
        teamId: '',
        projectKey: 'P',
      }),
    ).toBe('/reviews/r1/people/p1?project=P');
  });

  it('encodes ids that are not URL safe', () => {
    expect(toPersonPath({ base: 'reviews', reviewId: 'a/b', personKey: 'c d' })).toBe(
      '/reviews/a%2Fb/people/c%20d',
    );
  });
});

describe('parsePersonRoute', () => {
  it('reads a Reviews path', () => {
    expect(parsePersonRoute(at('/reviews/r1/people/p1'))).toEqual({
      base: 'reviews',
      reviewId: 'r1',
      personKey: 'p1',
      teamId: undefined,
      projectKey: undefined,
    });
  });

  it('reads an Insights path with filters, with or without the leading ?', () => {
    const expected = {
      base: 'insights',
      reviewId: 'r1',
      personKey: 'p1',
      teamId: 't1',
      projectKey: 'PRJ',
    };
    expect(parsePersonRoute(at('/insights/reviews/r1/people/p1', '?team=t1&project=PRJ'))).toEqual(
      expected,
    );
    expect(parsePersonRoute(at('/insights/reviews/r1/people/p1', 'team=t1&project=PRJ'))).toEqual(
      expected,
    );
  });

  it('accepts a trailing slash', () => {
    expect(parsePersonRoute(at('/reviews/r1/people/p1/'))?.personKey).toBe('p1');
  });

  it('decodes ids', () => {
    expect(parsePersonRoute(at('/reviews/a%2Fb/people/c%20d'))).toMatchObject({
      reviewId: 'a/b',
      personKey: 'c d',
    });
  });

  it('round trips with toPersonPath', () => {
    const route = {
      base: 'insights',
      reviewId: 'a/b',
      personKey: 'c d',
      teamId: 't 1',
      projectKey: 'PRJ',
    } as const;
    const [pathname, search = ''] = toPersonPath(route).split('?');
    expect(parsePersonRoute(at(pathname ?? '', search))).toEqual(route);
  });

  it('returns undefined for a malformed escape', () => {
    expect(parsePersonRoute(at('/reviews/%E0%A4%A/people/p1'))).toBeUndefined();
  });

  it.each([
    '/',
    '/reviews/r1',
    '/reviews/r1/people',
    '/reviews//people/p1',
    '/reviews/r1/people/p1/extra',
    '/settings/r1/people/p1',
    '/insights/r1/people/p1',
  ])('returns undefined for %s', (pathname) => {
    expect(parsePersonRoute(at(pathname))).toBeUndefined();
  });
});
