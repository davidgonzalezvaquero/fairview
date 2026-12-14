import type { RandomSource } from '../../../../assignment/domain/ports';
import { SAMPLE_PERIOD_PROFILES } from '../../sampleConstants';
import { pickSampleRating, profileFor } from '../pickSampleRating';

const peer = (periodIndex: number, competencyOrder = 1) => ({
  periodIndex,
  competencyOrder,
  isSelf: false,
});

/** Draws 0 to 99 in turn: every weight shows up in proportion to its percentage. */
const sweep = (hasEvidence: boolean, options: ReturnType<typeof peer>): Record<number, number> => {
  const counts: Record<number, number> = {};
  for (let draw = 0; draw < 100; draw += 1) {
    const rating = pickSampleRating(hasEvidence, { nextInt: () => draw }, options);
    counts[rating] = (counts[rating] ?? 0) + 1;
  }
  return counts;
};

const average = (counts: Record<number, number>): number =>
  Object.entries(counts).reduce((sum, [rating, times]) => sum + Number(rating) * times, 0) / 100;

describe('pickSampleRating', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7])(
    'without evidence never gives 1 or 5 in period %i',
    (periodIndex) => {
      for (const isSelf of [false, true]) {
        const ratings = Object.keys(sweep(false, { periodIndex, competencyOrder: 1, isSelf })).map(
          Number,
        );
        expect(ratings.every((rating) => rating >= 2 && rating <= 4)).toBe(true);
        // The same draw feeds the lift, so only a peer is guaranteed to show all three.
        if (!isSelf) expect(ratings.sort()).toEqual([2, 3, 4]);
      }
    },
  );

  it.each([0, 1, 2, 3, 4, 5, 6, 7])(
    'with evidence follows the weights of period %i',
    (periodIndex) => {
      const profile = SAMPLE_PERIOD_PROFILES[periodIndex]!;
      const counts = sweep(true, peer(periodIndex));
      for (const { rating, weight } of profile.peerWithEvidence)
        expect(counts[rating]).toBe(weight);
    },
  );

  it('weights add up to 100 in every profile', () => {
    for (const profile of SAMPLE_PERIOD_PROFILES) {
      for (const weights of [profile.peerWithEvidence, profile.peerWithoutEvidence]) {
        expect(weights.reduce((sum, item) => sum + item.weight, 0)).toBe(100);
      }
    }
  });

  it('the average rises from the oldest period to the most recent', () => {
    const averages = [7, 6, 5, 4, 3, 2, 1, 0].map((k) => average(sweep(true, peer(k))));
    expect(averages).toEqual([...averages].sort((left, right) => left - right));
    expect(averages[7]! - averages[0]!).toBeGreaterThan(0.5);
  });

  it('shifts the profile by competency and clamps it to the available periods', () => {
    expect(profileFor(1, 3)).toBe(SAMPLE_PERIOD_PROFILES[2]); // Collaboration: later
    expect(profileFor(1, 4)).toBe(SAMPLE_PERIOD_PROFILES[0]); // Communication: ahead
    expect(profileFor(0, 4)).toBe(SAMPLE_PERIOD_PROFILES[0]); // clamped at the first
    expect(profileFor(7, 3)).toBe(SAMPLE_PERIOD_PROFILES[7]); // clamped at the last
    expect(profileFor(2)).toBe(SAMPLE_PERIOD_PROFILES[2]); // no competency: no shift
  });

  it('lifts the Self rating one point only with the chance of the period', () => {
    const lifted = (draws: readonly number[], hasEvidence: boolean, periodIndex = 0) => {
      let call = 0;
      const random: RandomSource = { nextInt: () => draws[call++] ?? 0 };
      return pickSampleRating(hasEvidence, random, {
        periodIndex,
        competencyOrder: 1,
        isSelf: true,
      });
    };
    // Rating draw 20 is a 3 with evidence in period 0; the lift draw decides.
    expect(lifted([20, 9], true)).toBe(4);
    expect(lifted([20, 10], true)).toBe(3);
    // The ceiling is 4 without evidence and 5 with it.
    expect(lifted([99, 0], false)).toBe(4);
    expect(lifted([99, 0], true)).toBe(5);
  });

  it('Self gap closes over time: the lift chance is lowest in the most recent period', () => {
    const chances = SAMPLE_PERIOD_PROFILES.map((profile) => profile.selfLiftPercent);
    expect(chances).toEqual([...chances].sort((left, right) => left - right));
  });

  it('only asks the random source', () => {
    const random: RandomSource = { nextInt: jest.fn(() => 0) };
    pickSampleRating(true, random, peer(0));
    expect(random.nextInt).toHaveBeenCalledTimes(1);
  });
});

describe('pickSampleRating with a story shift (D-07 point 15)', () => {
  const range = (
    hasEvidence: boolean,
    options: Parameters<typeof pickSampleRating>[2],
  ): number[] => {
    const seen = new Set<number>();
    for (let draw = 0; draw < 100; draw += 1) {
      for (const fraction of [0, 250, 500, 999]) {
        let call = 0;
        // The first call picks the base rating, the second the random rounding.
        const random = { nextInt: (max: number) => (call++ === 0 ? draw % max : fraction % max) };
        seen.add(pickSampleRating(hasEvidence, random, options));
      }
    }
    return [...seen].sort();
  };

  it.each([-2, -1.4, 0, 0.7, 1.5])(
    'without evidence never gives 1 or 5, whatever the shift (%s)',
    (shift) => {
      for (const isSelf of [false, true]) {
        const seen = range(false, { periodIndex: 3, competencyOrder: 1, isSelf, shift });
        expect(seen.every((rating) => rating >= 2 && rating <= 4)).toBe(true);
      }
    },
  );

  it('with evidence stays inside 1 to 5 at the extremes of the shift', () => {
    for (const shift of [-2, 1.5]) {
      const seen = range(true, { periodIndex: 0, competencyOrder: 1, isSelf: false, shift });
      expect(seen.every((rating) => rating >= 1 && rating <= 5)).toBe(true);
    }
  });

  it('a negative shift lowers the average and a positive one raises it, near the shift', () => {
    const averageWith = (shift: number): number => {
      let state = 11;
      const random = {
        nextInt: (max: number) => {
          state = (state * 1103515245 + 12345) % 2147483648;
          return Math.floor((state / 2147483648) * max);
        },
      };
      let total = 0;
      for (let i = 0; i < 4000; i += 1) {
        total += pickSampleRating(true, random, {
          periodIndex: 1,
          competencyOrder: 1,
          isSelf: false,
          shift,
        });
      }
      return total / 4000;
    };
    const base = averageWith(0);
    expect(averageWith(-1.4)).toBeLessThan(base - 0.8);
    expect(averageWith(0.7)).toBeGreaterThan(base + 0.3);
  });

  it('a zero shift draws exactly like no shift for a peer (no random is consumed)', () => {
    const options = { periodIndex: 2, competencyOrder: 3, isSelf: false };
    for (let draw = 0; draw < 100; draw += 1) {
      expect(pickSampleRating(true, { nextInt: () => draw }, { ...options, shift: 0 })).toBe(
        pickSampleRating(true, { nextInt: () => draw }, options),
      );
    }
  });

  it('a Self shift replaces the usual lift of the period', () => {
    const random = { nextInt: () => 0 };
    const options = { periodIndex: 3, competencyOrder: 1, isSelf: true };
    // `nextInt` 0 would always lift: with a shift of 0 there is no lift.
    expect(pickSampleRating(true, random, options)).toBe(2);
    expect(pickSampleRating(true, random, { ...options, shift: 0 })).toBe(1);
  });
});
