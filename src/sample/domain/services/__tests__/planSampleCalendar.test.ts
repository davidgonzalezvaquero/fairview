import { planSampleCalendar } from '../planSampleCalendar';

const TEAMS = ['a', 'b', 'c'];
const summary = (today: string, teams = TEAMS) =>
  planSampleCalendar(`${today}T10:00:00.000Z`, teams).map(
    (slot) => `${slot.periodFrom}..${slot.periodTo} ${slot.teamIds.join('')}`,
  );

describe('planSampleCalendar', () => {
  it('gives 7 quarters and the previous calendar year, most recent period end first', () => {
    expect(summary('2026-12-14')).toEqual([
      '2026-09-15..2026-12-14 abc',
      '2026-06-16..2026-09-14 abc',
      '2026-03-17..2026-06-15 abc',
      '2025-12-16..2026-03-16 abc',
      '2025-01-01..2025-12-31 a',
      '2025-09-16..2025-12-15 bc',
      '2025-06-17..2025-09-15 bc',
      '2025-03-18..2025-06-16 bc',
    ]);
  });

  it('with one team the older quarters have nobody: the year and the current quarters stay', () => {
    const slots = planSampleCalendar('2026-12-14T10:00:00.000Z', ['a']);
    expect(slots.map((slot) => slot.teamIds.length)).toEqual([1, 1, 1, 1, 1, 0, 0, 0]);
  });

  it('keeps every slot, sorted, when today is early in the year', () => {
    const slots = planSampleCalendar('2027-01-02T10:00:00.000Z', TEAMS);
    expect(slots).toHaveLength(8);
    expect(slots.map((slot) => slot.periodTo)).toEqual(
      [...slots.map((slot) => slot.periodTo)].sort().reverse(),
    );
    expect(slots.find((slot) => slot.periodFrom === '2026-01-01')?.periodTo).toBe('2026-12-31');
  });
});
