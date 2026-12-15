import { SAMPLE_EVIDENCE_LIMIT } from '../../sampleConstants';
import { fillPeriodsWithoutEvidence } from '../fillPeriodsWithoutEvidence';
import { candidate } from '../__fixtures__/sampleFakes';

describe('fillPeriodsWithoutEvidence (sample data only)', () => {
  const recent = candidate('NEW-1', '2027-03-01T00:00:00.000Z');
  const older = candidate('MID-1', '2027-02-01T00:00:00.000Z');

  it('keeps the evidence of a period and falls back to the other issues of the person when empty', () => {
    const [full, empty] = fillPeriodsWithoutEvidence(
      [new Map([['a', [older]]]), new Map([['a', []]])],
      new Map([['a', [older, recent]]]),
    );
    expect(full!.get('a')!.map((c) => c.externalId)).toEqual(['MID-1']);
    expect(empty!.get('a')!.map((c) => c.externalId)).toEqual(['NEW-1', 'MID-1']);
  });

  it('a person with no issue at all stays without evidence, and the limit holds', () => {
    const many = Array.from({ length: SAMPLE_EVIDENCE_LIMIT + 3 }, (_, i) => candidate(`X-${i}`));
    const [period] = fillPeriodsWithoutEvidence(
      [new Map()],
      new Map([
        ['a', many],
        ['none', []],
      ]),
    );
    expect(period!.get('a')).toHaveLength(SAMPLE_EVIDENCE_LIMIT);
    expect(period!.get('none')).toEqual([]);
  });
});
