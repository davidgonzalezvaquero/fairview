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
  it.each([0, 1, 2, 3])('without evidence never gives 1 or 5 in period %i', (periodIndex) => {
    for (const isSelf of [false, true]) {
      const ratings = Object.keys(sweep(false, { periodIndex, competencyOrder: 1, isSelf })).map(
        Number,
      );
      expect(ratings.every((rating) => rating >= 2 && rating <= 4)).toBe(true);
      // The same draw feeds the lift, so only a peer is guaranteed to show all three.
      if (!isSelf) expect(ratings.sort()).toEqual([2, 3, 4]);
    }
  });

  it.each([0, 1, 2, 3])('with evidence follows the weights of period %i', (periodIndex) => {
    const profile = SAMPLE_PERIOD_PROFILES[periodIndex]!;
    const counts = sweep(true, peer(periodIndex));
    for (const { rating, weight } of profile.peerWithEvidence) expect(counts[rating]).toBe(weight);
  });

  it('weights add up to 100 in every profile', () => {
    for (const profile of SAMPLE_PERIOD_PROFILES) {
      for (const weights of [profile.peerWithEvidence, profile.peerWithoutEvidence]) {
        expect(weights.reduce((sum, item) => sum + item.weight, 0)).toBe(100);
      }
    }
  });

  it('the average rises from the oldest period to the most recent', () => {
    const averages = [3, 2, 1, 0].map((k) => average(sweep(true, peer(k))));
    expect(averages).toEqual([...averages].sort((left, right) => left - right));
    expect(averages[3]! - averages[0]!).toBeGreaterThan(0.5);
  });

  it('shifts the profile by competency and clamps it to the available periods', () => {
    expect(profileFor(1, 3)).toBe(SAMPLE_PERIOD_PROFILES[2]); // Collaboration: later
    expect(profileFor(1, 4)).toBe(SAMPLE_PERIOD_PROFILES[0]); // Communication: ahead
    expect(profileFor(0, 4)).toBe(SAMPLE_PERIOD_PROFILES[0]); // clamped at the first
    expect(profileFor(3, 3)).toBe(SAMPLE_PERIOD_PROFILES[3]); // clamped at the last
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
