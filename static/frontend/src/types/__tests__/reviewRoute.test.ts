import {
  parseAssessmentId,
  parseMyResultId,
  parseReviewId,
  parseTeamReviewId,
  toAssessmentPath,
  toMyResultPath,
  toReviewPath,
  toTeamReviewPath,
} from '../reviewRoute';

describe('path builders', () => {
  it('build the path of each page', () => {
    expect(toReviewPath('r1')).toBe('/reviews/r1');
    expect(toTeamReviewPath('r1')).toBe('/insights/reviews/r1');
    expect(toAssessmentPath('a1')).toBe('/pending-reviews/a1');
    expect(toMyResultPath('r1')).toBe('/my-results/r1');
  });

  it('encode ids that are not URL safe', () => {
    expect(toReviewPath('a/b c')).toBe('/reviews/a%2Fb%20c');
  });
});

describe.each([
  ['parseReviewId', parseReviewId, '/reviews'],
  ['parseTeamReviewId', parseTeamReviewId, '/insights/reviews'],
  ['parseAssessmentId', parseAssessmentId, '/pending-reviews'],
  ['parseMyResultId', parseMyResultId, '/my-results'],
])('%s', (_name, parse, base) => {
  it('reads the id', () => {
    expect(parse(`${base}/abc`)).toBe('abc');
  });

  it('accepts a trailing slash', () => {
    expect(parse(`${base}/abc/`)).toBe('abc');
  });

  it('decodes the id', () => {
    expect(parse(`${base}/a%2Fb%20c`)).toBe('a/b c');
  });

  it('returns undefined for a malformed escape', () => {
    expect(parse(`${base}/%E0%A4%A`)).toBeUndefined();
  });

  it('returns undefined without an id or with extra segments', () => {
    expect(parse(base)).toBeUndefined();
    expect(parse(`${base}/`)).toBeUndefined();
    expect(parse(`${base}/abc/people/x`)).toBeUndefined();
  });

  it('returns undefined for another section', () => {
    expect(parse('/settings/abc')).toBeUndefined();
    expect(parse('')).toBeUndefined();
  });
});

describe('parsers do not accept each other pages', () => {
  it('keeps review and team review apart', () => {
    expect(parseReviewId('/insights/reviews/abc')).toBeUndefined();
    expect(parseTeamReviewId('/reviews/abc')).toBeUndefined();
  });
});
