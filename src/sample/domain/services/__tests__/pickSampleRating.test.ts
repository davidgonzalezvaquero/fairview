import type { RandomSource } from '../../../../assignment/domain/ports';
import { pickSampleRating } from '../pickSampleRating';

const sweep = (hasEvidence: boolean): Set<number> => {
  const seen = new Set<number>();
  for (let draw = 0; draw < 100; draw += 1) {
    seen.add(pickSampleRating(hasEvidence, { nextInt: () => draw }));
  }
  return seen;
};

describe('pickSampleRating', () => {
  it('covers 1 to 5 with evidence', () => {
    expect([...sweep(true)].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('never gives 1 or 5 without evidence', () => {
    expect([...sweep(false)].sort()).toEqual([2, 3, 4]);
  });

  it('follows the approved weights', () => {
    const count = (hasEvidence: boolean): Record<number, number> => {
      const counts: Record<number, number> = {};
      for (let draw = 0; draw < 100; draw += 1) {
        const rating = pickSampleRating(hasEvidence, { nextInt: () => draw });
        counts[rating] = (counts[rating] ?? 0) + 1;
      }
      return counts;
    };
    expect(count(true)).toEqual({ 1: 5, 2: 15, 3: 35, 4: 30, 5: 15 });
    expect(count(false)).toEqual({ 2: 20, 3: 45, 4: 35 });
  });

  it('only asks the random source', () => {
    const random: RandomSource = { nextInt: jest.fn(() => 0) };
    pickSampleRating(true, random);
    expect(random.nextInt).toHaveBeenCalledTimes(1);
  });
});
