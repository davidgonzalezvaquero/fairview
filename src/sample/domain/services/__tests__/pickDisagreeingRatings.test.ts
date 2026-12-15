import { pickDisagreeingRatings } from '../pickDisagreeingRatings';
import { lcg } from '../__fixtures__/sampleFakes';

describe('pickDisagreeingRatings', () => {
  it('with evidence gives one low (1-2), one 3 and one high (4-5), at least 2 apart', () => {
    const lows = new Set<number>();
    const highs = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const sorted = [...pickDisagreeingRatings(true, lcg(seed))].sort();
      expect(sorted[1]).toBe(3);
      expect(sorted[0]).toBeLessThanOrEqual(2);
      expect(sorted[2]).toBeGreaterThanOrEqual(4);
      expect(new Set(sorted).size).toBe(3);
      expect(sorted[2]! - sorted[0]!).toBeGreaterThanOrEqual(2);
      lows.add(sorted[0]!);
      highs.add(sorted[2]!);
    }
    expect([...lows].sort()).toEqual([1, 2]);
    expect([...highs].sort()).toEqual([4, 5]);
  });

  it('without evidence gives 2, 3 and 4 only', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      expect([...pickDisagreeingRatings(false, lcg(seed))].sort()).toEqual([2, 3, 4]);
    }
  });

  it('the order depends only on the random source', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 100; seed += 1)
      orders.add(pickDisagreeingRatings(false, lcg(seed)).join());
    expect(orders.size).toBe(6);
    expect(pickDisagreeingRatings(true, lcg(9))).toEqual(pickDisagreeingRatings(true, lcg(9)));
  });
});
