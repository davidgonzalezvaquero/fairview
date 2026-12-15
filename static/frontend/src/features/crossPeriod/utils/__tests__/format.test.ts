import type { CompetencyTrendRowView, CrossPeriodReviewView } from '@shared/types';
import {
  RANGE_LABEL,
  changeText,
  competencyPoints,
  deltaText,
  lastValue,
  periodLabels,
  shortLabels,
  tooltipTitle,
} from '../format';

const review = (overrides: Partial<CrossPeriodReviewView> = {}): CrossPeriodReviewView => ({
  reviewId: 'r1',
  reviewName: 'Mid-year review',
  periodFrom: '2026-10-01',
  periodTo: '2026-12-31',
  periodLabel: 'Q4 2026',
  periodShortLabel: "Q4 '26",
  ...overrides,
});

const row = (overrides: Partial<CompetencyTrendRowView> = {}): CompetencyTrendRowView => ({
  competency: 'Communication',
  values: [3, 4],
  selfValues: [4, 5],
  change: 1,
  ...overrides,
});

const reviews = [
  review(),
  review({
    reviewId: 'r2',
    reviewName: 'Year end',
    periodLabel: 'Q1 2027',
    periodShortLabel: "Q1 '27",
  }),
];

describe('RANGE_LABEL', () => {
  it('names both ranges', () => {
    expect(RANGE_LABEL).toEqual({
      LAST_3_REVIEWS: 'Last 3 reviews',
      LAST_2_YEARS: 'Last 2 years',
    });
  });
});

describe('shortLabels and periodLabels', () => {
  it('return the labels in review order', () => {
    expect(shortLabels(reviews)).toEqual(["Q4 '26", "Q1 '27"]);
    expect(periodLabels(reviews)).toEqual(['Q4 2026', 'Q1 2027']);
  });

  it('return an empty list for no reviews', () => {
    expect(shortLabels([])).toEqual([]);
    expect(periodLabels([])).toEqual([]);
  });
});

describe('tooltipTitle', () => {
  it('joins the full period and the review name', () => {
    expect(tooltipTitle(review())).toBe('Q4 2026 · Mid-year review');
  });
});

describe('competencyPoints', () => {
  it('builds one point per review with peer and self values', () => {
    expect(competencyPoints(reviews, row())).toEqual([
      { review: "Q4 '26", title: 'Q4 2026 · Mid-year review', peers: 3, self: 4 },
      { review: "Q1 '27", title: 'Q1 2027 · Year end', peers: 4, self: 5 },
    ]);
  });

  it('keeps null values', () => {
    const points = competencyPoints(reviews, row({ values: [null, 4], selfValues: [4, null] }));
    expect(points.map(({ peers, self }) => [peers, self])).toEqual([
      [null, 4],
      [4, null],
    ]);
  });

  it('fills with null when the row has fewer values than reviews', () => {
    const points = competencyPoints(reviews, row({ values: [3], selfValues: [] }));
    expect(points.map(({ peers, self }) => [peers, self])).toEqual([
      [3, null],
      [null, null],
    ]);
  });

  it('keeps a zero value instead of turning it into null', () => {
    const [first] = competencyPoints(reviews, row({ values: [0], selfValues: [0] }));
    expect(first).toMatchObject({ peers: 0, self: 0 });
  });

  it('returns no points for no reviews', () => {
    expect(competencyPoints([], row())).toEqual([]);
  });
});

describe('lastValue', () => {
  it('returns the latest value', () => {
    expect(lastValue([1, 2, 3])).toBe(3);
  });

  it('skips trailing nulls', () => {
    expect(lastValue([1, 2, null, null])).toBe(2);
  });

  it('returns zero when it is the latest value', () => {
    expect(lastValue([3, 0])).toBe(0);
  });

  it('returns null for an empty list or one without values', () => {
    expect(lastValue([])).toBeNull();
    expect(lastValue([null, null])).toBeNull();
  });
});

describe('changeText', () => {
  it('shows nothing when there is no change', () => {
    expect(changeText(null)).toBeNull();
  });

  it('shows an up arrow for an increase', () => {
    expect(changeText(0.1)).toBe('↑ 0.1');
  });

  it('shows a down arrow and the size without sign for a decrease', () => {
    expect(changeText(-0.14)).toBe('↓ 0.1');
  });

  it('shows no arrow for zero', () => {
    expect(changeText(0)).toBe('0.0');
    expect(changeText(-0)).toBe('0.0');
  });

  it('rounds to one decimal', () => {
    expect(changeText(1)).toBe('↑ 1.0');
    expect(changeText(0.26)).toBe('↑ 0.3');
  });

  it('shows no arrow for a change that rounds to zero', () => {
    expect(changeText(0.04)).toBe('0.0');
    expect(changeText(-0.04)).toBe('0.0');
  });
});

describe('deltaText', () => {
  it('shows nothing without a change or without a previous review', () => {
    expect(deltaText(null, 'Q3 2026', 'rating')).toBeNull();
    expect(deltaText(0.1, null, 'rating')).toBeNull();
    expect(deltaText(null, null, 'points')).toBeNull();
  });

  it('writes a rating change with one decimal and the previous review', () => {
    expect(deltaText(0.1, 'Q3 2026', 'rating')).toBe('↑ 0.1 vs Q3 2026');
    expect(deltaText(-0.26, 'Q3 2026', 'rating')).toBe('↓ 0.3 vs Q3 2026');
  });

  it('writes a points change as it comes, with the pts unit', () => {
    expect(deltaText(5, 'Q3 2026', 'points')).toBe('↑ 5 pts vs Q3 2026');
    expect(deltaText(-12, 'Q3 2026', 'points')).toBe('↓ 12 pts vs Q3 2026');
  });

  it('does not round a points change', () => {
    expect(deltaText(2.5, 'Q3 2026', 'points')).toBe('↑ 2.5 pts vs Q3 2026');
  });

  it('shows no arrow for zero', () => {
    expect(deltaText(0, 'Q3 2026', 'rating')).toBe('0.0 vs Q3 2026');
    expect(deltaText(0, 'Q3 2026', 'points')).toBe('0 pts vs Q3 2026');
  });
});
