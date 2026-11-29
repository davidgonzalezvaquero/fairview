import { filterEvidenceByPeriod } from '../filterEvidenceByPeriod';
import { candidate } from '../__fixtures__/evidenceFakes';

const period = { periodFrom: '2026-07-01', periodTo: '2026-12-31' };

describe('filterEvidenceByPeriod', () => {
  it.each([
    ['2026-07-01T00:00:00.000Z', 1],
    ['2026-12-31T23:59:59.999Z', 1],
    ['2026-06-30T23:59:59.999Z', 0],
    ['2027-01-01T00:00:00.000Z', 0],
    ['not a date', 0],
  ])('keeps %s: %i', (date, count) => {
    const items = [candidate({ activityDates: [date] })];

    expect(filterEvidenceByPeriod(items, period)).toHaveLength(count);
  });

  it('needs only one date inside and drops items without dates', () => {
    const inside = candidate({ activityDates: ['2025-01-01', '2026-08-01'] });
    const undated = candidate({ activityDates: [] });

    expect(filterEvidenceByPeriod([inside, undated], period)).toEqual([inside]);
  });
});
