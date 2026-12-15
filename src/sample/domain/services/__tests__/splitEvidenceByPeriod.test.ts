import { filterEvidenceByPeriod } from '../../../../evidence/domain/services/filterEvidenceByPeriod';
import { SAMPLE_EVIDENCE_LIMIT } from '../../sampleConstants';
import { splitEvidenceByPeriod } from '../splitEvidenceByPeriod';
import { ACTIVITY_DAYS, candidate } from '../__fixtures__/sampleFakes';

const periods = [
  { periodFrom: '2027-01-01', periodTo: '2027-04-01' },
  { periodFrom: '2026-10-02', periodTo: '2026-12-31' },
  { periodFrom: '2026-07-03', periodTo: '2026-10-01' },
  { periodFrom: '2026-04-03', periodTo: '2026-07-02' },
];

describe('splitEvidenceByPeriod', () => {
  it('gives each period only the items with activity in it', () => {
    const items = ACTIVITY_DAYS.map((day, k) => candidate(`MC-${k}`, day));
    const [p0, p1, p2, p3] = splitEvidenceByPeriod(
      new Map([['a', items]]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(p0!.get('a')!.map((c) => c.externalId)).toEqual(['MC-0']);
    expect(p1!.get('a')!.map((c) => c.externalId)).toEqual(['MC-1']);
    expect(p2!.get('a')!.map((c) => c.externalId)).toEqual(['MC-2']);
    expect(p3!.get('a')!.map((c) => c.externalId)).toEqual(['MC-3']);
  });

  it('an item with activity in two periods appears in both', () => {
    const both = { ...candidate('MC-9'), activityDates: [ACTIVITY_DAYS[0], ACTIVITY_DAYS[1]] };
    const [p0, p1, p2] = splitEvidenceByPeriod(
      new Map([['a', [both]]]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(p0!.get('a')).toHaveLength(1);
    expect(p1!.get('a')).toHaveLength(1);
    expect(p2!.get('a')).toHaveLength(0);
  });

  it('an empty period does not affect the others, and every person is kept', () => {
    const result = splitEvidenceByPeriod(
      new Map([
        ['a', [candidate('MC-1', ACTIVITY_DAYS[3])]],
        ['b', []],
      ]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(result).toHaveLength(4);
    expect(result[0]!.get('a')).toEqual([]);
    expect(result[3]!.get('a')).toHaveLength(1);
    for (const period of result) expect(period.get('b')).toEqual([]);
  });

  it('keeps at most the limit per person and period, in the order received', () => {
    const many = Array.from({ length: SAMPLE_EVIDENCE_LIMIT + 5 }, (_, i) => candidate(`MC-${i}`));
    const [p0] = splitEvidenceByPeriod(new Map([['a', many]]), periods, filterEvidenceByPeriod);
    expect(p0!.get('a')!.map((c) => c.externalId)).toEqual(
      many.slice(0, SAMPLE_EVIDENCE_LIMIT).map((c) => c.externalId),
    );
  });
});

describe('splitEvidenceByPeriod: quota per period (D-07 point 15)', () => {
  it('150 recent items do not empty the oldest period', () => {
    const recent = Array.from({ length: 150 }, (_, i) => candidate(`NEW-${i}`, ACTIVITY_DAYS[0]));
    const [p0, , , p3] = splitEvidenceByPeriod(
      new Map([['a', [...recent, candidate('OLD-1', ACTIVITY_DAYS[3])]]]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(p0!.get('a')).toHaveLength(SAMPLE_EVIDENCE_LIMIT);
    expect(p3!.get('a')!.map((c) => c.externalId)).toEqual(['OLD-1']);
  });

  it('keeps the most recent activity of each period first, whatever the order received', () => {
    const [p0] = splitEvidenceByPeriod(
      new Map([
        [
          'a',
          [
            candidate('EARLY', '2027-01-05T00:00:00.000Z'),
            candidate('LATE', '2027-03-30T00:00:00.000Z'),
            candidate('MID', '2027-02-10T00:00:00.000Z'),
          ],
        ],
      ]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(p0!.get('a')!.map((c) => c.externalId)).toEqual(['LATE', 'MID', 'EARLY']);
  });

  it('an item with activity in two periods goes to both', () => {
    const both = { ...candidate('BOTH'), activityDates: [ACTIVITY_DAYS[0], ACTIVITY_DAYS[2]] };
    const [p0, p1, p2] = splitEvidenceByPeriod(
      new Map([['a', [both]]]),
      periods,
      filterEvidenceByPeriod,
    );
    expect(p0!.get('a')).toHaveLength(1);
    expect(p1!.get('a')).toHaveLength(0);
    expect(p2!.get('a')).toHaveLength(1);
  });
});
