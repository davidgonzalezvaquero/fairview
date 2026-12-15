import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import {
  makeCrossDependencies,
  NOW,
  peopleOf,
  reviewOf,
  sliceOf,
  type PeriodSeed,
} from '../__fixtures__/crossPeriodFakes';
import { hr, idOf, manager, teamNames, type PersonSeed } from '../__fixtures__/insightFakes';
import { aggregateAcrossReviews } from '../aggregateAcrossReviews';
import { getCrossPeriodInsights } from '../getCrossPeriodInsights';
import { selectCrossPeriodReviews } from '../selectCrossPeriodReviews';

const period = (
  id: string,
  periodTo: string,
  people: readonly PersonSeed[] = peopleOf([1, 2, 3]),
): PeriodSeed => ({ id, periodTo, people });

const aggregate = (...seeds: readonly PeriodSeed[]) =>
  aggregateAcrossReviews({ slices: seeds.map(sliceOf), teamNames });

const run = (
  seeds: readonly PeriodSeed[],
  input: Partial<Parameters<typeof getCrossPeriodInsights>[0]> = {},
) =>
  getCrossPeriodInsights(
    { viewer: hr, range: 'LAST_3_REVIEWS', ...input },
    makeCrossDependencies(seeds),
  );

const view = async (...args: Parameters<typeof run>) => {
  const result = await run(...args);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

const ids = (reviews: readonly { readonly reviewId: string }[]) => reviews.map((r) => r.reviewId);

const failedWith = (code: string) => ({ ok: false, error: { code } });

describe('selectCrossPeriodReviews', () => {
  const reviews = [
    reviewOf('d', '2026-06-30'),
    reviewOf('a', '2024-11-29'),
    reviewOf('c', '2025-06-30'),
    reviewOf('b', '2024-11-30'),
    reviewOf('open', '2026-09-30', { status: 'OPEN' }),
    reviewOf('draft', '2026-09-30', { status: 'DRAFT' }),
  ];
  const selected = (range: 'LAST_3_REVIEWS' | 'LAST_2_YEARS') =>
    selectCrossPeriodReviews(reviews, range, NOW).map((r) => r.id);

  it('keeps the 3 latest CLOSED reviews, oldest first', () => {
    expect(selected('LAST_3_REVIEWS')).toEqual(['b', 'c', 'd']);
  });

  it('keeps periods ending within the last 2 years, limit included', () => {
    expect(selected('LAST_2_YEARS')).toEqual(['b', 'c', 'd']);
  });

  it('breaks ties by periodFrom, closedAt and id', () => {
    const tied = [
      reviewOf('z', '2026-06-30', { closedAt: '2026-07-01' }),
      reviewOf('y', '2026-06-30', { closedAt: '2026-07-02' }),
      reviewOf('x', '2026-06-30', { closedAt: '2026-07-02' }),
      reviewOf('w', '2026-06-30', { periodFrom: '2026-01-01', closedAt: '2026-08-01' }),
    ];
    const order = selectCrossPeriodReviews(tied, 'LAST_2_YEARS', NOW).map((r) => r.id);
    expect(order).toEqual(['w', 'z', 'x', 'y']);
  });
});

describe('aggregateAcrossReviews thresholds', () => {
  it('hides every figure of a review with 2 people selected', () => {
    const result = aggregate(period('r1', '2026-06-30', peopleOf([1, 2])));
    expect(result.kpis).toMatchObject({
      teamAverage: { value: null, change: null, history: [null] },
      companyAverage: { value: null, change: null, history: [null] },
      ratingsWithEvidence: { value: null, change: null, history: [null] },
      completion: { value: null, change: null, history: [null] },
      selfPeersGap: { value: null, change: null, history: [null], direction: null },
    });
    expect(result.competencies.map((row) => row.values)).toEqual([[null], [null]]);
    expect(result.competencies.map((row) => row.selfValues)).toEqual([[null], [null]]);
    expect(result.teams[0]?.cells).toEqual([null]);
  });

  it('hides peer figures with 2 eligible people but keeps completion', () => {
    const people: readonly PersonSeed[] = [...peopleOf([1, 2]), { n: 3, submittedPeers: 2 }];
    const result = aggregate(period('r1', '2026-06-30', people));
    expect(result.kpis?.teamAverage?.value).toBeNull();
    expect(result.kpis?.selfPeersGap.value).toBeNull();
    expect(result.kpis?.completion.value).toBe(92);
    expect(result.competencies[0]?.values).toEqual([null]);
    expect(result.competencies[0]?.selfValues).toEqual([null]);
    expect(result.kpis?.completion.history).toEqual([92]);
    expect(result.kpis?.teamAverage?.history).toEqual([null]);
    expect(result.teams[0]?.cells).toEqual([null]);
  });

  it('shows figures with 3 eligible and leaves the others out of every peer number', () => {
    const people: readonly PersonSeed[] = [
      ...peopleOf([1, 2, 3], { self: 5, peers: [4, 4, 4] }),
      { n: 4, self: 1, peers: [1, 1, 1], submittedPeers: 2, peerEvidence: false },
    ];
    const result = aggregate(period('r1', '2026-06-30', people));
    expect(result.kpis).toMatchObject({
      teamAverage: { value: 4 },
      ratingsWithEvidence: { value: 100 },
      selfPeersGap: { value: 1, direction: 'SELF_HIGHER' },
    });
    expect(result.competencies.map((row) => row.values)).toEqual([[4], [4]]);
    expect(result.competencies.map((row) => row.selfValues)).toEqual([[5], [5]]);
    expect(result.teams[0]?.cells).toEqual([{ value: 4, delta: 0, band: 'SIMILAR_OR_HIGHER' }]);
  });

  it('hides selfValues unless 3 eligible people submitted their self-review', () => {
    const one: readonly PersonSeed[] = [
      { n: 1, self: 5 },
      { n: 2, self: null },
      { n: 3, self: null },
    ];
    expect(
      aggregate(period('r1', '2026-06-30', one)).competencies.map((r) => r.selfValues),
    ).toEqual([[null], [null]]);
    const three = peopleOf([1, 2, 3], { self: 5 });
    expect(
      aggregate(period('r1', '2026-06-30', three)).competencies.map((r) => r.selfValues),
    ).toEqual([[5], [5]]);
  });

  it('needs 3 gaps among the eligible people', () => {
    const people: readonly PersonSeed[] = [...peopleOf([1, 2]), { n: 3, self: null }];
    const result = aggregate(period('r1', '2026-06-30', people));
    expect(result.kpis?.teamAverage?.value).toBe(4);
    expect(result.kpis?.selfPeersGap).toMatchObject({
      value: null,
      change: null,
      history: [null],
      direction: null,
    });
  });

  it('applies the threshold to each team cell, with rows by name', () => {
    const people = [...peopleOf([1, 2]), ...peopleOf([3, 4, 5], { teamId: 't2' })];
    expect(aggregate(period('r1', '2026-06-30', people)).teams).toEqual([
      { teamId: 't1', teamName: 'Atlas', cells: [null] },
      {
        teamId: 't2',
        teamName: 'Boreal',
        cells: [{ value: 4, delta: 0, band: 'SIMILAR_OR_HIGHER' }],
      },
    ]);
  });
});

describe('aggregateAcrossReviews comparison', () => {
  const old = period('r1', '2025-06-30', peopleOf([1, 2, 3], { peers: [3, 3, 3] }));
  const recent = period('r2', '2026-06-30', peopleOf([1, 2, 3], { peers: [4, 4, 3] }));

  it('has no change with one review', () => {
    expect(aggregate(recent).kpis?.teamAverage).toMatchObject({
      value: 3.7,
      change: null,
      history: [3.7],
    });
  });

  it('subtracts the rounded values of the previous review, never pooling them', () => {
    const result = aggregate(old, recent);
    expect(result.kpis?.teamAverage).toMatchObject({
      value: 3.7,
      change: 0.7,
      history: [3, 3.7],
    });
    expect(result.kpis?.completion).toMatchObject({ value: 100, change: 0, history: [100, 100] });
    expect(result.competencies[0]?.values).toEqual([3, 3.7]);
  });

  it('keeps history aligned with reviews and ending in value, for every KPI', () => {
    const result = aggregate(old, period('r3', '2026-09-30', peopleOf([1, 2])), recent);
    const kpis = result.kpis;
    for (const kpi of [
      kpis?.teamAverage,
      kpis?.ratingsWithEvidence,
      kpis?.completion,
      kpis?.selfPeersGap,
    ]) {
      expect(kpi?.history).toHaveLength(result.reviews.length);
      expect(kpi?.history[kpi.history.length - 1]).toBe(kpi?.value);
    }
    expect(kpis?.teamAverage?.history).toEqual([3, null, 3.7]);
    for (const row of result.competencies) {
      expect(row.values).toHaveLength(3);
      expect(row.selfValues).toHaveLength(3);
    }
  });

  it('has no change when either side has no value', () => {
    const empty = period('r3', '2026-09-30', peopleOf([1, 2]));
    expect(aggregate(old, empty).kpis?.teamAverage).toMatchObject({
      value: null,
      change: null,
      history: [3, null],
    });
    const first = period('r0', '2025-01-31', peopleOf([1, 2]));
    expect(aggregate(first, recent).kpis?.teamAverage).toMatchObject({
      value: 3.7,
      change: null,
      history: [null, 3.7],
    });
  });

  it('joins competencies by name, keeps the latest label and marks absent ones', () => {
    const result = aggregate(
      { ...old, competencies: [' delivery ', 'Ownership'] },
      { ...recent, competencies: ['Delivery', 'Teamwork'] },
    );
    expect(result.competencies).toEqual([
      { competency: 'Delivery', values: [3, 3.7], selfValues: [4, 4], change: 0.7 },
      { competency: 'Ownership', values: [3, null], selfValues: [4, null], change: null },
      { competency: 'Teamwork', values: [null, 3.7], selfValues: [null, 4], change: null },
    ]);
  });
});

describe('getCrossPeriodInsights', () => {
  const t1 = peopleOf([1, 2, 3]);
  const t2 = peopleOf([4, 5, 6], { teamId: 't2' });

  it('uses CLOSED reviews only', async () => {
    const result = await view([
      period('r0', '2025-12-31'),
      period('r1', '2026-03-31'),
      { ...period('r2', '2026-06-30'), status: 'OPEN' },
    ]);
    expect(ids(result.reviews)).toEqual(['r0', 'r1']);
  });

  it('asks for sample reviews too, they count in the general insights (D-07 point 14)', async () => {
    const deps = makeCrossDependencies([period('r1', '2026-03-31')]);
    await getCrossPeriodInsights({ viewer: hr, range: 'LAST_3_REVIEWS' }, deps);
    expect(deps.reviews.listReviewsByStatus).toHaveBeenCalledWith('CLOSED', { kind: 'ALL' });
  });

  it('filters by team before applying the range', async () => {
    const seeds = [
      period('r1', '2025-03-31', t2),
      period('r2', '2025-06-30', t1),
      period('r3', '2025-09-30', t1),
      period('r4', '2025-12-31', t2),
      period('r5', '2026-03-31', t2),
    ];
    const result = await view(seeds, { teamId: 't2' });
    expect(ids(result.reviews)).toEqual(['r1', 'r4', 'r5']);
    expect(result.teams.map((row) => row.teamId)).toEqual(['t2']);
    expect(result.filters).toEqual({
      selected: { range: 'LAST_3_REVIEWS', teamId: 't2' },
      teams: [
        { id: 't1', name: 'Atlas' },
        { id: 't2', name: 'Boreal' },
      ],
    });
  });

  it('rejects an unknown team', async () => {
    await expect(run([period('r1', '2026-03-31')], { teamId: 'nope' })).resolves.toMatchObject(
      failedWith('VALIDATION_ERROR'),
    );
  });

  it('counts a team without a name in all teams but gives it no option or row', async () => {
    const seeds = [
      period('r0', '2025-12-31', peopleOf([1, 2, 3], { teamId: 't9' })),
      period('r1', '2026-03-31', peopleOf([1, 2, 3], { teamId: 't9' })),
    ];
    const result = await view(seeds);
    expect(result.filters.teams).toEqual([]);
    expect(result.teams).toEqual([]);
    expect(result.kpis?.companyAverage.value).toBe(4);
    await expect(run(seeds, { teamId: 't9' })).resolves.toMatchObject(
      failedWith('VALIDATION_ERROR'),
    );
  });

  it('returns an empty view to HR and FORBIDDEN to anyone else without people', async () => {
    const empty = await view([]);
    expect(empty).toMatchObject({ reviews: [], competencies: [], teams: [] });
    expect(empty.kpis).toBeUndefined();
    const seeds = [period('r0', '2025-12-31'), period('r1', '2026-03-31')];
    const participant = { actorAccountId: idOf(1), isHrAdmin: false };
    await expect(run([], { viewer: manager })).resolves.toMatchObject(failedWith('FORBIDDEN'));
    await expect(run(seeds, { viewer: manager })).resolves.toMatchObject(failedWith('FORBIDDEN'));
    await expect(run(seeds, { viewer: participant })).resolves.toMatchObject(
      failedWith('FORBIDDEN'),
    );
  });

  it('limits a manager to their reports in each review', async () => {
    const mine = peopleOf([1, 2, 3], { manager: manager.actorAccountId, peers: [5, 5, 5] });
    const others = peopleOf([4, 5, 6], { teamId: 't2', peers: [1, 1, 1] });
    const result = await view(
      [
        period('r1', '2025-06-30', others),
        period('r2', '2026-06-30', [...mine, ...others]),
        period('r3', '2026-09-30', [...mine, ...others]),
      ],
      { viewer: manager },
    );
    expect(ids(result.reviews)).toEqual(['r2', 'r3']);
    expect(result.kpis?.teamAverage).toMatchObject({ value: 5, change: 0, history: [5, 5] });
    expect(result.filters.teams).toEqual([{ id: 't1', name: 'Atlas' }]);
  });

  it('returns and logs no person, key or author', async () => {
    const spies = (['log', 'warn', 'error'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    );
    const result = await view([period('r1', '2025-06-30', t1), period('r2', '2026-06-30', t2)]);
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|key-|Person \d|personKey|asg-/);
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe('team cells relative to the average of each review (R7)', () => {
  const high = peopleOf([1, 2, 3], { peers: [5, 5, 5] });
  const low = peopleOf([4, 5, 6], { teamId: 't2', peers: [3, 3, 3] });

  it('subtracts the mean of all eligible people of that review', () => {
    const result = aggregate(period('r1', '2026-06-30', [...high, ...low]));
    expect(result.teams.map((row) => row.cells)).toEqual([
      [{ value: 5, delta: 1, band: 'SIMILAR_OR_HIGHER' }],
      [{ value: 3, delta: -1, band: 'CLEARLY_LOWER' }],
    ]);
  });

  it('never uses the mean of another review', () => {
    const flat = peopleOf([1, 2, 3, 4, 5, 6], { peers: [2, 2, 2] }).map((p) =>
      p.n > 3 ? { ...p, teamId: 't2' } : p,
    );
    const result = aggregate(
      period('r1', '2025-06-30', [...high, ...low]),
      period('r2', '2026-06-30', flat),
    );
    expect(result.teams.map((row) => row.cells)).toEqual([
      [
        { value: 5, delta: 1, band: 'SIMILAR_OR_HIGHER' },
        { value: 2, delta: 0, band: 'SIMILAR_OR_HIGHER' },
      ],
      [
        { value: 3, delta: -1, band: 'CLEARLY_LOWER' },
        { value: 2, delta: 0, band: 'SIMILAR_OR_HIGHER' },
      ],
    ]);
  });

  it('keeps the reference of the whole company when a team filter is applied', async () => {
    const seeds = [
      period('r1', '2025-06-30', [...high, ...low]),
      period('r2', '2026-06-30', [...high, ...low]),
    ];
    const result = await view(seeds, { teamId: 't2' });
    expect(result.teams).toEqual([
      {
        teamId: 't2',
        teamName: 'Boreal',
        cells: [
          { value: 3, delta: -1, band: 'CLEARLY_LOWER' },
          { value: 3, delta: -1, band: 'CLEARLY_LOWER' },
        ],
      },
    ]);
  });

  it('gives no cell to a team with fewer than 3 eligible people', () => {
    const small = peopleOf([4, 5], { teamId: 't2', peers: [1, 1, 1] });
    const result = aggregate(period('r1', '2026-06-30', [...high, ...small]));
    expect(result.teams.map((row) => row.cells)).toEqual([
      [{ value: 5, delta: 1.6, band: 'SIMILAR_OR_HIGHER' }],
      [null],
    ]);
  });

  it('gives no cell when the scope has fewer than 3 eligible people', () => {
    const result = aggregate(period('r1', '2026-06-30', peopleOf([1, 2])));
    expect(result.teams[0]?.cells).toEqual([null]);
  });
});

describe('company reference for a viewer with a partial scope', () => {
  const mine = peopleOf([1, 2, 3], { manager: manager.actorAccountId, peers: [5, 5, 5] });
  const outside = (numbers: readonly number[]) =>
    peopleOf(numbers, { teamId: 't2', self: 1, peers: [3, 3, 3], peerEvidence: false });
  const seeds = (others: readonly PersonSeed[]) => [
    period('r1', '2025-06-30', [...mine, ...others]),
    period('r2', '2026-06-30', [...mine, ...others]),
  ];
  const cellsOf = async (others: readonly PersonSeed[], input = {}) =>
    (await view(seeds(others), { viewer: manager, ...input })).teams.map((row) => row.cells);
  const twice = <T>(cell: T) => [cell, cell];

  it('compares with its own people when nobody is outside the scope', async () => {
    expect(await cellsOf([])).toEqual([twice({ value: 5, delta: 0, band: 'SIMILAR_OR_HIGHER' })]);
  });

  it.each([{ numbers: [4] }, { numbers: [4, 5] }])(
    'gives no cell with eligible people $numbers outside the scope',
    async ({ numbers }) => {
      expect(await cellsOf(outside(numbers))).toEqual([twice(null)]);
    },
  );

  it('compares with the whole company with 3 eligible people outside the scope', async () => {
    expect(await cellsOf(outside([4, 5, 6]))).toEqual([
      twice({ value: 5, delta: 1, band: 'SIMILAR_OR_HIGHER' }),
    ]);
  });

  it('does not count the viewer, who knows their own average, as one of the outsiders', async () => {
    const viewer = { actorAccountId: idOf(7), isHrAdmin: false };
    const reports = peopleOf([1, 2, 3], { manager: viewer.actorAccountId, peers: [5, 5, 5] });
    const people = [...reports, ...outside([4, 5, 7])];
    const result = await view(
      [period('r1', '2025-06-30', people), period('r2', '2026-06-30', people)],
      { viewer },
    );
    expect(result.teams.map((row) => row.cells)).toEqual([twice(null)]);
  });

  it('counts only eligible people outside the scope', async () => {
    const notEligible: readonly PersonSeed[] = [{ n: 6, teamId: 't2', submittedPeers: 2 }];
    expect(await cellsOf([...outside([4, 5]), ...notEligible])).toEqual([twice(null)]);
    expect(await cellsOf(notEligible)).toEqual([
      twice({ value: 5, delta: 0, band: 'SIMILAR_OR_HIGHER' }),
    ]);
  });

  it('keeps the guard when a team filter is applied', async () => {
    expect(await cellsOf(outside([4, 5]), { teamId: 't1' })).toEqual([twice(null)]);
  });

  it('uses the people outside the scope for the reference number only', async () => {
    const alone = await view(seeds([]), { viewer: manager });
    const company = await view(seeds(outside([4, 5, 6])), { viewer: manager });
    // Only the company average and the team cells see the people outside the scope.
    const rest = (result: typeof alone) => ({
      ...result,
      teams: [],
      kpis: {
        ...result.kpis,
        companyAverage: undefined,
        teamAverage: { ...result.kpis?.teamAverage, companyHistory: undefined },
        ratingsWithEvidence: { ...result.kpis?.ratingsWithEvidence, companyHistory: undefined },
        completion: { ...result.kpis?.completion, companyHistory: undefined },
        selfPeersGap: { ...result.kpis?.selfPeersGap, companyHistory: undefined },
      },
    });
    expect(rest(company)).toEqual(rest(alone));
    expect(company.teams.map((row) => row.teamId)).toEqual(['t1']);
  });

  it('gives a manager their team next to the company average', async () => {
    const result = await view(seeds(outside([4, 5, 6])), { viewer: manager });
    expect(result.kpis?.teamAverage?.history).toEqual([5, 5]);
    expect(result.kpis?.companyAverage.history).toEqual([4, 4]);
  });

  it('gives no company average while the guard applies', async () => {
    const result = await view(seeds(outside([4, 5])), { viewer: manager });
    expect(result.kpis?.companyAverage.history).toEqual([null, null]);
  });

  it('gives the company evidence, completion and gap next to the viewer’s own figures', async () => {
    const kpis = (await view(seeds(outside([4, 5, 6])), { viewer: manager })).kpis;
    expect(kpis?.ratingsWithEvidence.history).toEqual([100, 100]);
    expect(kpis?.ratingsWithEvidence.companyHistory).toEqual([50, 50]);
    expect(kpis?.teamAverage?.companyHistory).toEqual([4, 4]);
    expect(kpis?.completion.companyHistory).toHaveLength(2);
    expect(kpis?.selfPeersGap.companyHistory).toHaveLength(2);
  });

  it.each([[[4]], [[4, 5]]])(
    'gives no company figure at all with eligible people %j outside the scope',
    async (numbers) => {
      const kpis = (await view(seeds(outside(numbers)), { viewer: manager })).kpis;
      expect(kpis?.ratingsWithEvidence.companyHistory).toEqual([null, null]);
      expect(kpis?.completion.companyHistory).toEqual([null, null]);
      expect(kpis?.selfPeersGap.companyHistory).toEqual([null, null]);
      expect(kpis?.teamAverage?.companyHistory).toEqual([null, null]);
    },
  );

  it('guards the company gap on people with a self-review, not only on eligible people', async () => {
    const others: readonly PersonSeed[] = [
      ...peopleOf([4], { teamId: 't2', self: 1, peers: [3, 3, 3] }),
      ...peopleOf([5, 6], { teamId: 't2', self: null, peers: [3, 3, 3] }),
    ];
    const kpis = (await view(seeds(others), { viewer: manager })).kpis;
    // 3 eligible people outside: the average and evidence show, but only 1 of them has a gap.
    expect(kpis?.companyAverage.history).toEqual([4, 4]);
    expect(kpis?.selfPeersGap.companyHistory).toEqual([null, null]);
  });

  it('guards the company completion on people outside the scope who have assignments', async () => {
    const notEligible: readonly PersonSeed[] = [
      { n: 6, teamId: 't2', submittedPeers: 2 },
      { n: 7, teamId: 't2', submittedPeers: 1 },
    ];
    const kpis = (await view(seeds(notEligible), { viewer: manager })).kpis;
    expect(kpis?.completion.companyHistory).toEqual([null, null]);
  });

  it('sends the company series to an HR admin too, equal to the bars until a team is filtered', async () => {
    const kpis = (await view(seeds(outside([4, 5, 6])))).kpis;
    expect(kpis?.ratingsWithEvidence.companyHistory).toEqual(kpis?.ratingsWithEvidence.history);
    expect(kpis?.completion.companyHistory).toEqual(kpis?.completion.history);
    expect(kpis?.selfPeersGap.companyHistory).toEqual(kpis?.selfPeersGap.history);
    const team = (await view(seeds(outside([4, 5, 6])), { teamId: 't2' })).kpis;
    expect(team?.ratingsWithEvidence.companyHistory).toEqual([50, 50]);
  });

  it('compares no team for an HR admin until one is filtered', async () => {
    const all = await view(seeds(outside([4, 5, 6])));
    expect(all.kpis?.teamAverage).toBeUndefined();
    expect(all.kpis?.companyAverage.value).toBe(4);
    const team = await view(seeds(outside([4, 5, 6])), { teamId: 't2' });
    expect(team.kpis?.teamAverage?.value).toBe(3);
    expect(team.kpis?.companyAverage.value).toBe(4);
  });

  it('leaves the reference of an HR admin with everyone in scope', () => {
    const result = aggregate(period('r1', '2026-06-30', [...mine, ...outside([4, 5])]));
    expect(result.teams.map((row) => row.cells)).toEqual([
      [{ value: 5, delta: 0.8, band: 'SIMILAR_OR_HIGHER' }],
      [null],
    ]);
  });
});

describe('reviews without answers and notEnoughReviews (R11, R12)', () => {
  const empty = (id: string, periodTo: string): PeriodSeed =>
    period(id, periodTo, peopleOf([1, 2, 3], { self: null, submittedPeers: 0 }));

  it('leaves out a closed review without submitted assignments, and its completion change', async () => {
    const partial = peopleOf([1, 2, 3], { submittedPeers: 1 });
    const seeds = [period('r1', '2025-06-30', partial), period('r2', '2026-03-31', partial)];
    const base = await view(seeds);
    const withEmpty = await view([...seeds, empty('r3', '2026-06-30')]);
    expect(ids(withEmpty.reviews)).toEqual(['r1', 'r2']);
    expect(withEmpty.kpis?.completion).toEqual(base.kpis?.completion);
    expect(withEmpty.kpis?.completion.value).not.toBe(0);
  });

  it('counts the 3 latest reviews after leaving out the empty ones', async () => {
    const result = await view([
      period('r1', '2025-03-31'),
      period('r2', '2025-06-30'),
      period('r3', '2025-09-30'),
      period('r4', '2025-12-31'),
      empty('r5', '2026-03-31'),
    ]);
    expect(ids(result.reviews)).toEqual(['r2', 'r3', 'r4']);
  });

  it.each([
    [0, []],
    [1, [period('r1', '2026-03-31')]],
    [2, [period('r1', '2026-03-31'), empty('r2', '2026-06-30')]],
  ])('flags notEnoughReviews with %i usable reviews and returns empty views', async (_n, seeds) => {
    const result = await view(seeds);
    expect(result.notEnoughReviews).toBe(true);
    expect(result).toMatchObject({
      reviews: [],
      competencies: [],
      teams: [],
    });
    expect(result.kpis).toBeUndefined();
  });

  it('shows the comparison with 2 usable reviews', async () => {
    const result = await view([period('r1', '2025-06-30'), period('r2', '2026-06-30')]);
    expect(result.notEnoughReviews).toBe(false);
    expect(ids(result.reviews)).toEqual(['r1', 'r2']);
  });

  it('counts reviews after the team filter, before the range', async () => {
    const t2 = peopleOf([4, 5, 6], { teamId: 't2' });
    const seeds = [
      period('r1', '2025-06-30'),
      period('r2', '2026-06-30', t2),
      period('r3', '2026-09-30'),
    ];
    expect((await view(seeds, { teamId: 't2' })).notEnoughReviews).toBe(true);
    expect((await view(seeds, { teamId: 't1' })).notEnoughReviews).toBe(false);
  });

  it('asks which reviews have answers once for all of them', async () => {
    const seeds = ['a', 'b', 'c', 'd', 'e'].map((id, i) => period(`r${id}`, `2025-0${i + 1}-28`));
    const deps = makeCrossDependencies(seeds);
    await getCrossPeriodInsights({ viewer: hr, range: 'LAST_3_REVIEWS' }, deps);
    expect(deps.presence.listReviewIdsWithSubmissions).toHaveBeenCalledTimes(1);
    expect(deps.presence.listReviewIdsWithSubmissions).toHaveBeenCalledWith(
      expect.arrayContaining(['ra', 'rb', 'rc', 'rd', 're']),
    );
  });

  it('exposes no person in the new fields', async () => {
    const result = await view([period('r1', '2025-06-30'), period('r2', '2026-06-30')]);
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|key-|asg-|scopePersonIds/);
  });
});

describe('period labels and context line (D-07 point 15)', () => {
  it('labels every shown review with the quarter of its period end and builds the periods text', async () => {
    const result = await view([
      period('a', '2026-06-30'),
      period('b', '2026-09-30'),
      period('c', '2026-12-31'),
    ]);
    expect(result.reviews.map((r) => [r.periodLabel, r.periodShortLabel])).toEqual([
      ['Q2 2026', "Q2 '26"],
      ['Q3 2026', "Q3 '26"],
      ['Q4 2026', "Q4 '26"],
    ]);
    expect(result.periodsText).toBe('Q2, Q3 and Q4 2026');
    expect(result.reviews[0]?.reviewName).toBe('Review a');
  });

  it('computes labels over the reviews shown, after the range and the team filter', async () => {
    // The oldest review is out of the range: it takes no part in the labels.
    const result = await view([
      period('old', '2026-09-29'),
      period('x', '2026-09-30'),
      period('y', '2026-12-30'),
      period('z', '2026-12-31'),
    ]);
    expect(result.reviews.map((r) => r.reviewId)).toEqual(['x', 'y', 'z']);
    // y and z end in the same quarter (Q4): they use the month range; x stays a quarter.
    expect(result.reviews.map((r) => r.periodLabel)[0]).toBe('Q3 2026');
    expect(result.reviews.map((r) => r.periodLabel).slice(1)).not.toContain('Q4 2026');
    expect(new Set(result.reviews.map((r) => r.periodLabel)).size).toBe(3);
    expect(new Set(result.reviews.map((r) => r.periodShortLabel)).size).toBe(3);
  });

  it('gives an empty periods text and no sample flag when nothing is shown', async () => {
    const result = await view([period('only', '2026-06-30')]);
    expect(result).toMatchObject({ reviews: [], periodsText: '', includesSampleData: false });
  });

  it('puts only the review data in the labels: no person in the DTO', async () => {
    const result = await view([period('a', '2026-06-30'), period('b', '2026-09-30')]);
    expect(findPeerAuthorLeak(result)).toBeUndefined();
  });
});
