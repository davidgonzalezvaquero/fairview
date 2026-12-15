import type { EvidenceCandidate } from '../../../../evidence/domain/entities';
import type { SamplePeriodPlan, SamplePersonPlan } from '../../sampleStories';
import { applyProjectDecline } from '../applyProjectDecline';
import { pickDecliningProject } from '../pickDecliningProject';
import { candidate, lcg } from '../__fixtures__/sampleFakes';

const flat = (): SamplePeriodPlan => ({ present: true, peerShift: 0, wide: false });
const planOf = (accountId: string, present = [true, true, true, true]): SamplePersonPlan => ({
  accountId,
  teamId: 't',
  story: 'ORDINARY',
  periods: present.map((p) => ({ ...flat(), present: p })),
});

const evidence = (
  entries: Readonly<Record<string, readonly string[]>>,
): ReadonlyMap<string, readonly EvidenceCandidate[]> =>
  new Map(Object.entries(entries).map(([id, keys]) => [id, keys.map((key) => candidate(key))]));

const ten = Array.from({ length: 10 }, (_, i) => `p${i}`);

describe('pickDecliningProject', () => {
  it('needs 3 people with evidence of the project and at most 70 % of the set', () => {
    const latest = evidence({
      p0: ['PAY-1'],
      p1: ['PAY-2'],
      p2: ['PAY-3'],
      p3: ['ALL-1'],
      p4: ['ALL-2'],
      p5: ['ALL-3'],
      p6: ['ALL-4'],
      p7: ['ALL-5'],
      p8: ['ALL-6'],
      p9: ['ALL-7', 'TWO-1'],
    });
    // ALL has 7 of 10 people (70 %, allowed); PAY has 3; TWO has 1 (too few).
    const picks = new Set<string | undefined>();
    for (let seed = 1; seed <= 60; seed += 1)
      picks.add(pickDecliningProject(latest, 10, lcg(seed)));
    expect([...picks].sort()).toEqual(['ALL', 'PAY']);
  });

  it('a project that all people share is not a candidate (nothing to compare it with)', () => {
    const latest = evidence(Object.fromEntries(ten.map((id) => [id, ['ALL-1']])));
    expect(pickDecliningProject(latest, 10, lcg(1))).toBeUndefined();
  });

  it('returns nothing without candidates, and ignores evidence that is not a Jira key', () => {
    expect(
      pickDecliningProject(evidence({ p0: ['PAY-1'], p1: ['PAY-2'] }), 10, lcg(1)),
    ).toBeUndefined();
    expect(pickDecliningProject(new Map(), 10, lcg(1))).toBeUndefined();
    const odd = evidence({ p0: ['x'], p1: ['y'], p2: ['z'] });
    expect(pickDecliningProject(odd, 10, lcg(1))).toBeUndefined();
  });
});

describe('applyProjectDecline', () => {
  const byPeriod = (
    k0: Record<string, readonly string[]>,
    k1: Record<string, readonly string[]> = {},
  ) => [evidence(k0), evidence(k1), evidence({}), evidence({})];

  it('lowers k0 for the people of the project (and k1 if they were in it) and marks the project', () => {
    const plans = ten.map((id) => planOf(id));
    const result = applyProjectDecline(
      plans,
      byPeriod(
        { p0: ['PAY-1'], p1: ['PAY-2'], p2: ['PAY-3'], p3: ['OTH-1'], p4: ['OTH-2'] },
        { p0: ['PAY-9'] },
      ),
      lcg(2),
    );
    const of = (id: string) => result.find((plan) => plan.accountId === id)!;
    expect(of('p0').periods[0]?.peerShift).toBe(-1.1);
    expect(of('p0').periods[1]?.peerShift).toBe(-0.4);
    expect(of('p1').periods[0]?.peerShift).toBe(-1.1);
    expect(of('p1').periods[1]?.peerShift).toBe(0);
    expect(of('p0').periods[0]?.theme).toBe('HANDOVERS');
    expect(of('p0').projectKeyByPeriod).toEqual(['PAY', 'PAY', undefined, undefined]);
    expect(of('p1').projectKeyByPeriod).toEqual(['PAY', undefined, undefined, undefined]);
    expect(of('p3')).toEqual(plans[3]);
    expect(of('p9')).toEqual(plans[9]);
  });

  it('leaves the plans alone without a candidate project', () => {
    const plans = ten.map((id) => planOf(id));
    expect(applyProjectDecline(plans, byPeriod({ p0: ['PAY-1'] }), lcg(1))).toEqual(plans);
    expect(applyProjectDecline(plans, [], lcg(1))).toEqual(plans);
  });

  it('does not touch a person who is not present in the period', () => {
    const plans = [
      ...ten.slice(0, 3).map((id) => planOf(id)),
      planOf('late', [true, false, false, false]),
      ...ten.slice(4).map((id) => planOf(id)),
    ];
    const result = applyProjectDecline(
      plans,
      byPeriod(
        { p0: ['PAY-1'], p1: ['PAY-2'], late: ['PAY-3'], p4: ['PAY-4'] },
        { late: ['PAY-5'] },
      ),
      lcg(1),
    );
    const late = result.find((plan) => plan.accountId === 'late')!;
    expect(late.periods[1]?.peerShift).toBe(0);
  });
});
