import { formatShortDate } from '../formatShortDate';

describe('formatShortDate', () => {
  it('writes month and day without the year', () => {
    expect(formatShortDate('2027-01-15')).toBe('Jan 15');
  });

  it('reads the date in UTC, whatever the local time zone', () => {
    expect(formatShortDate('2027-03-01T00:00:00.000Z')).toBe('Mar 1');
    expect(formatShortDate('2027-02-28T23:59:59.999Z')).toBe('Feb 28');
  });

  it('returns the input unchanged when it is not a date', () => {
    expect(formatShortDate('whenever')).toBe('whenever');
    expect(formatShortDate('')).toBe('');
  });
});
