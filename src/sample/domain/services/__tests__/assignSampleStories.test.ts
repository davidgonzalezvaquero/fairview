import { SAMPLE_CLOSED_REVIEWS } from '../../sampleConstants';
import type { SamplePersonPlan } from '../../sampleStories';
import { assignSampleStories } from '../assignSampleStories';
import type { SamplePerson } from '../selectSamplePeople';
import { lcg } from '../__fixtures__/sampleFakes';

const peopleOf = (sizes: Readonly<Record<string, number>>): readonly SamplePerson[] =>
  Object.entries(sizes).flatMap(([teamId, size]) =>
    Array.from({ length: size }, (_, i) => ({ accountId: `${teamId}-${i}`, teamId })),
  );

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

const storiesOf = (plans: readonly SamplePersonPlan[]) =>
  plans.filter((plan) => plan.story !== 'ORDINARY');

describe('assignSampleStories', () => {
  it.each([
    [4, 2],
    [5, 2],
    [8, 4],
    [12, 6],
    [13, 6],
  ])('with %i people gives a story to at most %i of them, one story per person', (size, slots) => {
    for (const seed of SEEDS) {
      const people = peopleOf({ a: size });
      const plans = assignSampleStories(people, 'a-0', lcg(seed));
      expect(plans).toHaveLength(size);
      expect(plans.map((p) => p.accountId)).toEqual(people.map((p) => p.accountId));
      expect(storiesOf(plans).length).toBeLessThanOrEqual(slots);
      expect(storiesOf(plans).length).toBeGreaterThanOrEqual(Math.min(slots, size) - 1);
    }
  });

  it('with 12 people in teams of 4 gives 6 stories minus the new joiner who cannot be given (teams under 5)', () => {
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 4, b: 4, c: 4 }), 'a-0', lcg(seed));
      expect(plans.some((p) => p.story === 'NEW_JOINER')).toBe(false);
      expect(storiesOf(plans)).toHaveLength(5);
    }
  });

  it('never makes the loader a new joiner, and a new joiner only joins a team of 5 or more', () => {
    for (const seed of SEEDS) {
      const people = peopleOf({ a: 6, b: 4 });
      const plans = assignSampleStories(people, 'a-1', lcg(seed));
      for (const plan of plans.filter((p) => p.story === 'NEW_JOINER')) {
        expect(plan.accountId).not.toBe('a-1');
        expect(plan.teamId).toBe('a');
      }
    }
  });

  it('at most floor(N / 4) new joiners, and every team keeps 4 people in every old review', () => {
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 6, b: 6 }), 'a-0', lcg(seed));
      expect(plans.filter((p) => p.story === 'NEW_JOINER').length).toBeLessThanOrEqual(3);
      for (let k = 0; k < SAMPLE_CLOSED_REVIEWS; k += 1) {
        for (const teamId of ['a', 'b']) {
          const present = plans.filter((p) => p.teamId === teamId && p.periods[k]?.present).length;
          expect(present).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  it('a new joiner is present in the latest period and absent from the oldest ones, from J = 0 or 1', () => {
    let seen = 0;
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 8 }), 'a-0', lcg(seed));
      for (const plan of plans.filter((p) => p.story === 'NEW_JOINER')) {
        seen += 1;
        const present = plan.periods.map((p) => p.present);
        expect([
          [true, ...Array<boolean>(SAMPLE_CLOSED_REVIEWS - 1).fill(false)],
          [true, true, ...Array<boolean>(SAMPLE_CLOSED_REVIEWS - 2).fill(false)],
        ]).toContainEqual(present);
      }
      for (const plan of plans.filter((p) => p.story !== 'NEW_JOINER')) {
        expect(plan.periods.every((p) => p.present)).toBe(true);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('with one team there is no team dip: nobody shares a shift outside their story', () => {
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 8 }), 'a-0', lcg(seed));
      for (const plan of plans.filter((p) => p.story === 'ORDINARY')) {
        expect(plan.periods.every((p) => p.peerShift === 0)).toBe(true);
      }
    }
  });

  it('with two or more teams exactly one team of 3 or more dips, at k1 or k2, and recovers after', () => {
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 6, b: 6 }), 'a-0', lcg(seed));
      const dipping = ['a', 'b'].filter((teamId) =>
        plans
          .filter((p) => p.teamId === teamId && p.story === 'ORDINARY')
          .every((p) => p.periods.some((period) => period.peerShift <= -1.2)),
      );
      expect(dipping).toHaveLength(1);
    }
  });

  it('forces a valley at k1 whenever some dip is drawn', () => {
    for (const seed of SEEDS) {
      const plans = assignSampleStories(peopleOf({ a: 6, b: 6 }), 'a-0', lcg(seed));
      const valleyAtK1 = plans.some((p) => (p.periods[1]?.peerShift ?? 0) <= -1.2);
      expect(valleyAtK1).toBe(true);
    }
  });

  it('RECOVERS_AFTER_DIP goes down at T and is back at k0; INFLATED closes the gap; UNDERRATES too', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      for (const plan of storiesOf(assignSampleStories(peopleOf({ a: 12 }), 'a-0', lcg(seed)))) {
        seen.add(plan.story);
        const [k0, k1, k2, k3] = plan.periods.map((p) => p.peerShift) as [
          number,
          number,
          number,
          number,
        ];
        const gap = (k: number) =>
          (plan.periods[k]?.selfShift ?? 0) - (plan.periods[k]?.peerShift ?? 0);
        if (plan.story === 'RECOVERS_AFTER_DIP') {
          expect(Math.min(k1, k2)).toBeLessThanOrEqual(-1.4);
          expect(k0).toBeGreaterThan(Math.min(k1, k2));
        }
        if (plan.story === 'INFLATED_SELF_CLOSES') {
          expect(gap(3)).toBeGreaterThan(gap(0));
          expect(gap(0)).toBeGreaterThan(0);
        }
        if (plan.story === 'UNDERRATES_SELF') {
          expect(gap(0)).toBeLessThan(0);
          expect(gap(3)).toBeLessThan(gap(0));
        }
        if (plan.story === 'STEADY_STRONG')
          expect([k0, k1, k2, k3].every((s) => s >= 0.7)).toBe(true);
        if (plan.story === 'PEERS_DISAGREE') expect(plan.periods.every((p) => p.wide)).toBe(true);
      }
    }
    expect(seen.size).toBe(6);
  });

  it('is reproducible with the same random source and different with another', () => {
    const people = peopleOf({ a: 8 });
    const first = assignSampleStories(people, 'a-0', lcg(5));
    expect(assignSampleStories(people, 'a-0', lcg(5))).toEqual(first);
    const others = SEEDS.map((seed) =>
      JSON.stringify(assignSampleStories(people, 'a-0', lcg(seed))),
    );
    expect(new Set(others).size).toBeGreaterThan(10);
  });

  it('the plan depends on the reviewed person only: no reviewer, no id in a story', () => {
    const plans = assignSampleStories(peopleOf({ a: 8 }), 'a-0', lcg(3));
    for (const plan of plans) {
      expect(Object.keys(plan).sort()).toEqual(['accountId', 'periods', 'story', 'teamId']);
    }
  });
});
