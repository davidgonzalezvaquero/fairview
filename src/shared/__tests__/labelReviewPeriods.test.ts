import { formatPeriodRange } from '../formatPeriodRange';
import { describeReviewPeriods, labelReviewPeriods } from '../labelReviewPeriods';

const period = (periodFrom: string, periodTo: string) => ({ periodFrom, periodTo });

describe('formatPeriodRange', () => {
  it('writes the months inside one year and a year at each end when it crosses one', () => {
    expect(formatPeriodRange('2026-09-09', '2026-12-08')).toBe('Sep–Dec 2026');
    expect(formatPeriodRange('2025-11-10', '2026-02-08')).toBe('Nov 2025–Feb 2026');
  });

  it('uses the UTC day, with no shift at month edges', () => {
    expect(formatPeriodRange('2026-01-01', '2026-03-31')).toBe('Jan–Mar 2026');
    expect(formatPeriodRange('2025-12-31', '2026-03-31')).toBe('Dec 2025–Mar 2026');
  });
});

describe('labelReviewPeriods', () => {
  it('labels each period with the calendar quarter of periodTo', () => {
    const labels = labelReviewPeriods([
      period('2026-01-01', '2026-03-31'),
      period('2026-04-01', '2026-06-30'),
      period('2026-07-01', '2026-09-30'),
      period('2026-10-01', '2026-12-31'),
    ]);
    expect(labels.map((l) => l.label)).toEqual(['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026']);
    expect(labels.map((l) => l.shortLabel)).toEqual(["Q1 '26", "Q2 '26", "Q3 '26", "Q4 '26"]);
  });

  it('writes each short label with its own year', () => {
    const labels = labelReviewPeriods([
      period('2025-10-01', '2025-12-31'),
      period('2026-01-01', '2026-03-31'),
    ]);
    expect(labels.map((l) => l.shortLabel)).toEqual(["Q4 '25", "Q1 '26"]);
  });

  it('numbers the reviews that end in the same quarter and never switches to months', () => {
    const labels = labelReviewPeriods([
      period('2026-04-01', '2026-06-30'),
      period('2026-07-03', '2026-10-01'),
      period('2026-10-02', '2026-12-31'),
    ]);
    expect(labels.map((l) => l.label)).toEqual(['Q2 2026', 'Q4 2026 (1)', 'Q4 2026 (2)']);
    expect(labels.map((l) => l.shortLabel)).toEqual(["Q2 '26", "Q4 '26 (1)", "Q4 '26 (2)"]);
  });

  it('numbers identical periods in the order received and leaves the others alone', () => {
    const labels = labelReviewPeriods([
      period('2026-07-01', '2026-09-28'),
      period('2026-07-01', '2026-09-28'),
      period('2026-01-01', '2026-03-31'),
    ]);
    expect(labels.map((l) => l.label)).toEqual(['Q3 2026 (1)', 'Q3 2026 (2)', 'Q1 2026']);
  });

  it('labels a period that crosses a year by the quarter of its end', () => {
    const labels = labelReviewPeriods([
      period('2025-11-05', '2026-01-20'),
      period('2025-12-01', '2026-02-10'),
    ]);
    expect(labels.map((l) => l.shortLabel)).toEqual(["Q1 '26 (1)", "Q1 '26 (2)"]);
  });

  it('always returns unique labels', () => {
    const labels = labelReviewPeriods([
      period('2026-09-16', '2026-12-15'),
      period('2026-09-17', '2026-12-16'),
      period('2026-06-18', '2026-09-16'),
    ]);
    expect(new Set(labels.map((l) => l.label)).size).toBe(3);
    expect(new Set(labels.map((l) => l.shortLabel)).size).toBe(3);
  });

  it('labels a period of 330 days or more as the year of periodTo', () => {
    const labels = labelReviewPeriods([
      period('2025-01-01', '2025-12-31'),
      // 330 days, both ends included, across two years.
      period('2025-04-06', '2026-03-01'),
    ]);
    expect(labels).toEqual([
      { label: 'Year 2025', shortLabel: '2025' },
      { label: 'Year 2026', shortLabel: '2026' },
    ]);
  });

  it('does not treat 329 days as a year', () => {
    const labels = labelReviewPeriods([period('2025-01-01', '2025-11-25')]);
    expect(labels).toEqual([{ label: 'Q4 2025', shortLabel: "Q4 '25" }]);
  });

  it('keeps a quarter label next to the annual review that ends in that quarter', () => {
    const labels = labelReviewPeriods([
      period('2025-01-01', '2025-12-31'),
      period('2025-10-01', '2025-12-31'),
    ]);
    expect(labels.map((l) => l.label)).toEqual(['Year 2025', 'Q4 2025']);
  });

  it('adds (1), (2) to annual reviews of the same year', () => {
    const labels = labelReviewPeriods([
      period('2025-01-01', '2025-12-31'),
      period('2025-01-01', '2025-12-15'),
    ]);
    expect(labels).toEqual([
      { label: 'Year 2025 (1)', shortLabel: '2025 (1)' },
      { label: 'Year 2025 (2)', shortLabel: '2025 (2)' },
    ]);
  });

  it('returns nothing for no periods', () => {
    expect(labelReviewPeriods([])).toEqual([]);
  });
});

describe('describeReviewPeriods', () => {
  it('lists quarters of one year as the v2 context line', () => {
    expect(describeReviewPeriods(['Q2 2026', 'Q3 2026', 'Q4 2026'])).toBe('Q2, Q3 and Q4 2026');
    expect(describeReviewPeriods(['Q3 2026', 'Q4 2026'])).toBe('Q3 and Q4 2026');
  });

  it('uses the full labels when the year changes or a label is a range', () => {
    expect(describeReviewPeriods(['Q4 2025', 'Q1 2026', 'Q2 2026'])).toBe(
      'Q4 2025, Q1 2026 and Q2 2026',
    );
    expect(describeReviewPeriods(['Jul–Oct 2026', 'Oct–Dec 2026'])).toBe(
      'Jul–Oct 2026 and Oct–Dec 2026',
    );
  });

  it('keeps annual labels whole', () => {
    expect(describeReviewPeriods(['Year 2025', 'Q1 2026', 'Q2 2026'])).toBe(
      'Year 2025, Q1 2026 and Q2 2026',
    );
  });

  it('handles one review and none', () => {
    expect(describeReviewPeriods(['Q4 2026'])).toBe('Q4 2026');
    expect(describeReviewPeriods([])).toBe('');
  });
});
