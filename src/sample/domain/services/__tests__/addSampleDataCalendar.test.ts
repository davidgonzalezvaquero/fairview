import { filterEvidenceByPeriod } from '../../../../evidence/domain/services/filterEvidenceByPeriod';
import { labelReviewPeriods } from '../../../../shared/labelReviewPeriods';
import type { SampleDataSet } from '../../ports';
import { addSampleData } from '../addSampleData';
import {
  candidate,
  fakeReader,
  fakeRepository,
  lcg,
  sequentialIds,
  teamsDirectory,
} from '../__fixtures__/sampleFakes';

const TODAY = '2026-12-14T10:00:00.000Z';
/** Early in a year the previous year is slot 1, not slot 4. */
const EARLY = '2027-01-05T10:00:00.000Z';
const LOADER = 'acc-loader';
const names = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `${prefix}${String(i).padStart(2, '0')}`);
const FIVE = {
  t1: names('a', 5),
  t2: names('b', 4),
  t3: names('c', 4),
  t4: names('d', 4),
  t5: names('e', 4),
};
const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Only recent Jira activity, as on a young site: the older periods have none of their own. */
const recentOnly = (teams: Record<string, readonly string[]>) =>
  fakeReader(
    Object.fromEntries(
      [...Object.values(teams).flat(), LOADER].map((id) => [
        id,
        [1, 2, 3].map((n) => candidate(`PRJ-${id}-${n}`, '2026-12-01T00:00:00.000Z')),
      ]),
    ),
  );

const run = async (
  teams: Record<string, readonly string[]>,
  seed = 1,
  now = TODAY,
  teamIds = Object.keys(teams),
) => {
  const samples = fakeRepository();
  const result = await addSampleData(
    { actorAccountId: LOADER, teamIds },
    {
      directory: teamsDirectory(teams),
      collaborators: { findCollaborators: async () => [] },
      ids: sequentialIds(),
      random: lcg(seed),
      clock: { now: () => now },
      samples,
      reader: recentOnly(teams),
      filterByPeriod: filterEvidenceByPeriod,
      enqueueSummaries: async () => 1,
    },
  );
  return { result, set: samples.sets[0]! };
};

const closedOf = (set: SampleDataSet) => set.reviews.filter((r) => r.status === 'CLOSED');

const statsOf = (set: SampleDataSet, reviewId: string) => {
  const assignments = new Map(
    set.assignments.filter((a) => a.reviewId === reviewId).map((a) => [a.id, a] as const),
  );
  const answers = set.answers.filter((a) => assignments.has(a.assignmentId));
  const withEvidence = new Set(set.evidence.map((e) => e.answerId));
  const isPeer = (assignmentId: string) => assignments.get(assignmentId)!.type === 'PEER';
  const peers = answers.filter((a) => isPeer(a.assignmentId));
  const selfs = answers.filter((a) => !isPeer(a.assignmentId));
  const mean = (list: typeof answers) => list.reduce((s, a) => s + a.rating, 0) / list.length;
  return {
    share: peers.filter((a) => withEvidence.has(a.id)).length / peers.length,
    average: mean(peers),
    gap: mean(selfs) - mean(peers),
    covered: new Set(answers.filter((a) => withEvidence.has(a.id)).map((a) => a.questionId)),
  };
};

describe('addSampleData calendar (D-07, 2026-12-14)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('with 5 teams: 8 Closed and 1 Open, each with the teams of its period', async () => {
    const { result, set } = await run(FIVE);
    // 21 distinct people: 20 of the cap, and the 4 per team minimum fills it, plus the loader.
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 9, peopleCount: 21 } });
    const teamsOf = (reviewId: string) =>
      [...new Set(set.participants.filter((p) => p.reviewId === reviewId).map((p) => p.teamId))]
        .sort()
        .join();
    const closed = closedOf(set);
    expect(closed.map((r) => r.teamIds.join())).toEqual([
      ...Array<string>(4).fill('t1,t2,t3,t4,t5'),
      't1',
      ...Array<string>(3).fill('t2,t3,t4,t5'),
    ]);
    for (const review of closed) expect(teamsOf(review.id)).toBe(review.teamIds.join());
    expect(set.reviews.find((r) => r.status === 'OPEN')!.teamIds).toHaveLength(5);
  });

  it('names every Closed review with the label of its period, the annual one included', async () => {
    const { set } = await run(FIVE);
    const closed = closedOf(set);
    expect(closed.map((r) => r.name)).toEqual(
      labelReviewPeriods(closed).map(({ label }) => `Sample – ${label}`),
    );
    expect(closed[4]).toMatchObject({
      name: 'Sample – Year 2025',
      periodFrom: '2025-01-01',
      periodTo: '2025-12-31',
    });
  });

  it('keeps every window inside its period and over, also early in a year', async () => {
    for (const today of [TODAY, '2027-01-01T08:00:00.000Z', '2027-04-02T08:00:00.000Z']) {
      const { set } = await run(FIVE, 1, today);
      expect(closedOf(set)).toHaveLength(8);
      for (const review of closedOf(set)) {
        expect(review.windowOpens >= review.periodFrom).toBe(true);
        expect(review.windowCloses < review.periodTo).toBe(true);
        expect(review.windowCloses < today.slice(0, 10)).toBe(true);
      }
    }
  });

  it('with one team: the year and the 4 current quarters', async () => {
    const { result, set } = await run({ t1: names('a', 6) });
    expect(result.ok && result.value.reviewsCreated).toBe(6);
    expect(closedOf(set).map((r) => r.periodFrom)).toContain('2025-01-01');
  });

  it('leaves out the reviews whose teams have fewer than 4 people', async () => {
    // The loader joins team 1: 3 + 1 make the year; team 2 alone has the older quarters.
    const enough = await run({ t1: names('a', 3), t2: names('b', 5) });
    expect(enough.result.ok && enough.result.value.reviewsCreated).toBe(9);
    // Team 2 is too small for the older quarters.
    const smallRest = await run({ t1: names('a', 8), t2: names('b', 2) });
    expect(smallRest.result.ok && smallRest.result.value.reviewsCreated).toBe(6);
    expect(closedOf(smallRest.set).map((r) => r.teamIds.join())).toEqual([
      ...Array<string>(4).fill('t1,t2'),
      't1',
    ]);
    // The first team is too small for the year: another team takes it.
    const smallFirst = await run({ t1: names('a', 2), t2: names('b', 6) });
    expect(smallFirst.result.ok && smallFirst.result.value.reviewsCreated).toBe(6);
    expect(closedOf(smallFirst.set).find((r) => r.periodFrom === '2025-01-01')?.teamIds).toEqual([
      't2',
    ]);
  });

  it.each([TODAY, EARLY])(
    'every question of every Closed review has an answer with evidence (%s)',
    async (today) => {
      for (const seed of SEEDS) {
        const { set } = await run(FIVE, seed, today);
        for (const review of closedOf(set)) {
          const questions = set.questions.filter((q) => q.reviewId === review.id);
          expect(statsOf(set, review.id).covered.size).toBe(questions.length);
        }
      }
    },
  );

  it.each([TODAY, EARLY])(
    'the share of peer answers with evidence ramps from 40-50% to 80-90% (%s)',
    async (today) => {
      for (const teams of [FIVE, { t1: names('a', 4) }]) {
        for (const seed of SEEDS) {
          const { set } = await run(teams, seed, today);
          const shares = closedOf(set).map((r) => statsOf(set, r.id).share);
          const oldestFirst = [...shares].reverse();
          expect(oldestFirst[0]).toBeGreaterThanOrEqual(0.4);
          expect(oldestFirst[0]).toBeLessThanOrEqual(0.5);
          expect(shares[0]).toBeGreaterThanOrEqual(0.8);
          expect(shares[0]).toBeLessThanOrEqual(0.9);
          expect(oldestFirst).toEqual([...oldestFirst].sort((a, b) => a - b));
        }
      }
    },
  );

  it.each([TODAY, EARLY])(
    'over many loads the average rises and the Self-Peers gap closes (%s)',
    async (today) => {
      const totals = Array.from({ length: 8 }, () => ({ average: 0, gap: 0 }));
      for (const seed of SEEDS) {
        const { set } = await run(FIVE, seed, today);
        closedOf(set).forEach((review, index) => {
          const stats = statsOf(set, review.id);
          totals[index]!.average += stats.average / SEEDS.length;
          totals[index]!.gap += stats.gap / SEEDS.length;
        });
      }
      expect(totals[0]!.average - totals[7]!.average).toBeGreaterThan(0.2);
      expect(totals[7]!.gap).toBeGreaterThan(totals[0]!.gap);
    },
  );
});
