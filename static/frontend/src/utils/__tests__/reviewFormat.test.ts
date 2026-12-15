import { formatDate, formatPeriod, statusLabel } from '../reviewFormat';

describe('statusLabel', () => {
  it.each([
    ['DRAFT', 'Draft'],
    ['OPEN', 'Open'],
    ['CLOSED', 'Closed'],
  ] as const)('labels %s as %s', (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });
});

describe('formatDate', () => {
  it('writes month, day and year in English', () => {
    expect(formatDate('2027-03-31')).toBe('Mar 31, 2027');
  });

  it('reads the date in UTC, whatever the local time zone', () => {
    expect(formatDate('2027-01-01T00:00:00.000Z')).toBe('Jan 1, 2027');
    expect(formatDate('2027-01-01T23:59:59.999Z')).toBe('Jan 1, 2027');
  });

  it('returns the input unchanged when it is not a date', () => {
    expect(formatDate('not a date')).toBe('not a date');
    expect(formatDate('')).toBe('');
  });
});

describe('formatPeriod', () => {
  it('writes the year once when both dates share it', () => {
    expect(formatPeriod('2027-01-01', '2027-03-31')).toBe('Jan 1 – Mar 31, 2027');
  });

  it('writes both years when they differ', () => {
    expect(formatPeriod('2026-10-01', '2027-03-31')).toBe('Oct 1, 2026 – Mar 31, 2027');
  });

  it('works for a period inside a single day', () => {
    expect(formatPeriod('2027-05-05', '2027-05-05')).toBe('May 5 – May 5, 2027');
  });

  it('keeps an unparsable start in full', () => {
    expect(formatPeriod('soon', '2027-03-31')).toBe('soon – Mar 31, 2027');
  });

  it('keeps an unparsable end and shows the start in full', () => {
    expect(formatPeriod('2027-01-01', 'later')).toBe('Jan 1, 2027 – later');
  });
});
