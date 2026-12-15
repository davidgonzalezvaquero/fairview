import { peopleOf, sliceOf, type PeriodSeed } from '../__fixtures__/crossPeriodFakes';
import { teamNames } from '../__fixtures__/insightFakes';
import { aggregateAcrossReviews } from '../aggregateAcrossReviews';

const period = (
  id: string,
  periodTo: string,
  peers: readonly [1 | 2 | 3 | 4 | 5, 1 | 2 | 3 | 4 | 5, 1 | 2 | 3 | 4 | 5],
  numbers: readonly number[] = [1, 2, 3],
): PeriodSeed => ({ id, periodTo, people: peopleOf(numbers, { peers }) });

describe('competency change', () => {
  const rows = (...seeds: readonly PeriodSeed[]) =>
    aggregateAcrossReviews({ slices: seeds.map(sliceOf), teamNames }).competencies;

  it('is the latest review minus the previous one, with one decimal', () => {
    const result = rows(
      period('r1', '2025-06-30', [3, 3, 3]),
      period('r2', '2026-06-30', [3, 4, 4]),
    );
    expect(result.map((row) => [row.values, row.change])).toEqual([
      [[3, 3.7], 0.7],
      [[3, 3.7], 0.7],
    ]);
    const up = rows(period('r1', '2025-06-30', [3, 3, 3]), period('r2', '2026-06-30', [4, 4, 4]));
    expect(up.map((row) => row.change)).toEqual([1, 1]);
    const down = rows(period('r1', '2025-06-30', [5, 5, 5]), period('r2', '2026-06-30', [4, 4, 4]));
    expect(down.map((row) => row.change)).toEqual([-1, -1]);
  });

  it('is null when either review hides the competency', () => {
    const hidden = rows(
      period('r1', '2025-06-30', [3, 3, 3]),
      period('r2', '2026-06-30', [4, 4, 4], [1, 2]),
    );
    expect(hidden.map((row) => row.change)).toEqual([null, null]);
    // Latest review hidden: no change even if the older value is known.
    expect(hidden.map((row) => row.values)).toEqual([
      [3, null],
      [3, null],
    ]);
  });

  it('is null with a single review', () => {
    const single = rows(period('r1', '2025-06-30', [3, 3, 3]));
    expect(single.map((row) => row.change)).toEqual([null, null]);
  });
});
