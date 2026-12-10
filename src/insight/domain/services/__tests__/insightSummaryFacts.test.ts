import {
  makeCrossDependencies,
  peopleOf,
  sliceOf,
  type PeriodSeed,
} from '../__fixtures__/crossPeriodFakes';
import {
  dataset,
  hr,
  makeDependencies,
  teamNames,
  type PersonSeed,
} from '../__fixtures__/insightFakes';
import { aggregateAcrossReviews } from '../aggregateAcrossReviews';
import { buildAcrossReviewsFacts } from '../buildAcrossReviewsFacts';
import { buildReviewCompetencyFacts } from '../buildReviewCompetencyFacts';
import { buildTrendFacts } from '../buildTrendFacts';
import { getCrossPeriodInsights } from '../getCrossPeriodInsights';
import { getInsights } from '../getInsights';

const period = (
  id: string,
  periodTo: string,
  peers: readonly [1 | 2 | 3 | 4 | 5, 1 | 2 | 3 | 4 | 5, 1 | 2 | 3 | 4 | 5],
  numbers: readonly number[] = [1, 2, 3],
): PeriodSeed => ({ id, periodTo, people: peopleOf(numbers, { peers }) });

const crossFacts = async (...seeds: readonly PeriodSeed[]) => {
  const result = await getCrossPeriodInsights(
    { viewer: hr, range: 'LAST_3_REVIEWS' },
    makeCrossDependencies(seeds),
  );
  if (!result.ok) throw new Error(result.error.code);
  return buildAcrossReviewsFacts(result.value);
};

describe('buildTrendFacts', () => {
  const labels = ['Q1 2026', 'Q2 2026', 'Q3 2026'];

  it('describes a series that keeps going up', () => {
    expect(buildTrendFacts(labels, [3, 3.4, 4], 'RATING')).toEqual({
      unit: 'RATING',
      periods: labels,
      values: [3, 3.4, 4],
      change: 0.6,
      changeSinceFirst: 1,
      direction: 'UP',
      streak: 2,
    });
  });

  it('counts the streak of the latest steps and calls a turn MIXED', () => {
    expect(buildTrendFacts(labels, [4, 3, 2], 'PERCENT')).toMatchObject({
      direction: 'DOWN',
      streak: 2,
      change: -1,
    });
    expect(buildTrendFacts(labels, [3, 4, 3.5], 'RATING')).toMatchObject({
      direction: 'MIXED',
      streak: 1,
      change: -0.5,
    });
    expect(buildTrendFacts(labels, [3, 3, 3], 'RATING')).toMatchObject({
      direction: 'FLAT',
      streak: 2,
      change: 0,
    });
    expect(buildTrendFacts(labels, [3, 4, 4], 'RATING')).toMatchObject({
      direction: 'MIXED',
      streak: 1,
    });
  });

  it('gives nothing for a series with a hidden value or a single review', () => {
    expect(buildTrendFacts(labels, [3, null, 4], 'RATING')).toBeUndefined();
    expect(buildTrendFacts(['Q1 2026'], [3], 'RATING')).toBeUndefined();
    expect(buildTrendFacts(labels, [3, 4], 'RATING')).toBeUndefined();
  });
});

describe('buildAcrossReviewsFacts', () => {
  it('turns the comparison into series, a closing gap and competency counts', async () => {
    const facts = await crossFacts(
      period('r1', '2025-06-30', [3, 3, 3]),
      period('r2', '2026-06-30', [4, 4, 4]),
    );

    expect(facts?.peerAverage).toMatchObject({
      unit: 'RATING',
      periods: ['Q2 2025', 'Q2 2026'],
      values: [3, 4],
      change: 1,
      direction: 'UP',
    });
    expect(facts?.completion).toMatchObject({ unit: 'PERCENT', values: [100, 100] });
    // Self is 4: the gap goes from 1 to 0, so self and peers get closer.
    expect(facts?.selfPeersGap).toMatchObject({ unit: 'GAP', values: [1, 0], closing: true });
    expect(facts?.competencies).toEqual({ total: 2, up: 2, flat: 0, down: [] });
  });

  it('names the competencies that went down, sorted', async () => {
    const facts = await crossFacts(
      period('r1', '2025-06-30', [4, 4, 4]),
      period('r2', '2026-06-30', [3, 3, 3]),
    );

    expect(facts?.competencies).toEqual({
      total: 2,
      up: 0,
      flat: 0,
      down: ['Delivery', 'Teamwork'],
    });
    expect(facts?.selfPeersGap).toMatchObject({ values: [0, 1], closing: false });
  });

  it('omits every series with a hidden value, so the LLM never learns it exists', async () => {
    // The second review has 2 people: every figure of it is hidden (3-people rule).
    const facts = await crossFacts(
      period('r1', '2025-06-30', [3, 3, 3]),
      period('r2', '2026-06-30', [4, 4, 4], [1, 2]),
    );
    expect(facts).toBeUndefined();
  });

  it('gives nothing without two reviews', async () => {
    expect(await crossFacts(period('r1', '2025-06-30', [3, 3, 3]))).toBeUndefined();
  });

  it('carries no person, team, review or id', async () => {
    const facts = await crossFacts(
      period('r1', '2025-06-30', [3, 3, 3]),
      period('r2', '2026-06-30', [4, 4, 4]),
    );
    expect(JSON.stringify(facts)).not.toMatch(
      /acc-|Person|Review r|Atlas|Boreal|reviewId|teamId|accountId|"r[12]"/,
    );
  });
});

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

describe('buildReviewCompetencyFacts', () => {
  const closedView = async (...seeds: readonly PersonSeed[]) => {
    const result = await getInsights(
      { reviewId: 'r1', viewer: hr },
      makeDependencies(dataset(...seeds)),
    );
    if (!result.ok) throw new Error(result.error.code);
    return result.value;
  };
  const three: readonly PersonSeed[] = [
    { n: 1, self: 5, peers: [3, 3, 3] },
    { n: 2, self: 5, peers: [3, 3, 3] },
    { n: 3, self: 5, peers: [3, 3, 3] },
  ];

  it('finds the biggest and the closest gap, keeping the question order on a tie', async () => {
    const view = await closedView(...three);
    expect(buildReviewCompetencyFacts(view)).toEqual({
      competencies: [
        { name: 'Question 1', self: 5, peers: 3, gap: 2 },
        { name: 'Question 2', self: 5, peers: 3, gap: 2 },
      ],
      biggestGap: 'Question 1',
      closestGap: 'Question 2',
    });
  });

  it('picks by the absolute gap', async () => {
    const view = await closedView(...three);
    const [first, second] = view.competencies ?? [];
    const facts = buildReviewCompetencyFacts({
      ...view,
      competencies: [
        { ...first!, selfAverage: 3, peersAverage: 4.5 },
        { ...second!, selfAverage: 4, peersAverage: 3.5 },
      ],
    });
    expect(facts).toMatchObject({ biggestGap: 'Question 1', closestGap: 'Question 2' });
    expect(facts?.competencies.map((c) => c.gap)).toEqual([-1.5, 0.5]);
  });

  it('gives nothing with fewer than 2 competencies with both averages', async () => {
    const view = await closedView(...three);
    const [first, second] = view.competencies ?? [];
    expect(
      buildReviewCompetencyFacts({
        ...view,
        competencies: [first!, { ...second!, peersAverage: null }],
      }),
    ).toBeUndefined();
    expect(buildReviewCompetencyFacts({ ...view, competencies: undefined })).toBeUndefined();
  });

  it('carries no person or id', async () => {
    const view = await closedView(...three);
    expect(JSON.stringify(buildReviewCompetencyFacts(view))).not.toMatch(
      /acc-|key-|Person|questionId|r1/,
    );
  });
});
