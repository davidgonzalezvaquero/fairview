import { formatClosedSampleName, formatOpenSampleName, formatSamplePeriod } from '../formatSampleReviewName';

describe('formatSampleReviewName', () => {
  it('writes the months of a period inside one year', () => {
    expect(formatSamplePeriod('2026-09-09', '2026-12-08')).toBe('Sep–Dec 2026');
  });

  it('writes the year at each end when the period crosses a year', () => {
    expect(formatSamplePeriod('2025-11-10', '2026-02-08')).toBe('Nov 2025–Feb 2026');
  });

  it('uses the UTC day, with no shift at month edges', () => {
    expect(formatSamplePeriod('2026-01-01', '2026-03-31')).toBe('Jan–Mar 2026');
    expect(formatSamplePeriod('2025-12-31', '2026-03-31')).toBe('Dec 2025–Mar 2026');
  });

  it('names the Closed and the Open reviews', () => {
    expect(formatClosedSampleName('DEISER', { periodFrom: '2026-09-09', periodTo: '2026-12-08' })).toBe(
      'Sample – DEISER – Sep–Dec 2026',
    );
    expect(formatClosedSampleName('DEISER', { periodFrom: '2025-11-10', periodTo: '2026-02-08' })).toBe(
      'Sample – DEISER – Nov 2025–Feb 2026',
    );
    expect(formatOpenSampleName('DEISER')).toBe('Sample – DEISER – In progress');
  });
});
