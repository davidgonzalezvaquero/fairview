import type {
  CollaborationSignalsGateway,
  RandomSource,
} from '../../../../assignment/domain/ports';
import { filterEvidenceByPeriod } from '../../../../evidence/domain/services/filterEvidenceByPeriod';
import { assertNoPeerAuthorLeak } from '../../../../shared/anonymity';
import { SAMPLE_ENQUEUE_DEADLINE_MS, SAMPLE_MAX_PEOPLE } from '../../sampleConstants';
import type { SampleDataSet } from '../../ports';
import { addSampleData, type AddSampleDataDependencies } from '../addSampleData';
import {
  ACTIVITY_DAYS,
  MEMBERS,
  NOW,
  candidate,
  cyclingRandom,
  directory,
  fakeRepository,
  fakeReader,
  sequentialIds,
} from '../__fixtures__/sampleFakes';

const LOADER = 'acc-loader';

/** Seeded and well spread, unlike the cycling source: the ratings then follow their weights. */
const lcg = (seed: number): RandomSource => {
  let state = seed;
  return {
    nextInt: (max) => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return Math.floor((state / 2147483648) * max);
    },
  };
};

/** Every person has one Jira item in each of the four periods. */
const allPeriods = (accountIds: readonly string[]) =>
  fakeReader(
    Object.fromEntries(
      accountIds.map((id) => [
        id,
        ACTIVITY_DAYS.map((day, k) => candidate(`MC-${id.slice(-1)}${k}`, day)),
      ]),
    ),
  );

const setup = (overrides: Partial<AddSampleDataDependencies> = {}) => {
  const samples = fakeRepository();
  const findCollaborators = jest.fn(async () => []);
  const collaborators: CollaborationSignalsGateway = { findCollaborators };
  const enqueueSummaries = jest.fn<Promise<number>, [string]>(async () => 3);
  const reader = allPeriods([...MEMBERS, LOADER]);
  const dependencies: AddSampleDataDependencies = {
    directory: directory(),
    collaborators,
    ids: sequentialIds(),
    random: cyclingRandom(),
    clock: { now: () => NOW },
    samples,
    reader,
    filterByPeriod: filterEvidenceByPeriod,
    enqueueSummaries,
    ...overrides,
  };
  return { samples, findCollaborators, enqueueSummaries, reader, dependencies };
};

const run = async (overrides: Partial<AddSampleDataDependencies> = {}, actor = LOADER) => {
  const context = setup(overrides);
  const result = await addSampleData(
    { actorAccountId: actor, teamIds: ['team-1'] },
    context.dependencies,
  );
  return { ...context, result, set: context.samples.sets[0]! };
};

const closedOf = (set: SampleDataSet) => set.reviews.filter((review) => review.status === 'CLOSED');
const openOf = (set: SampleDataSet) => set.reviews.find((review) => review.status === 'OPEN')!;
const answersOf = (set: SampleDataSet, reviewId: string) => {
  const assignmentIds = new Set(
    set.assignments.filter((a) => a.reviewId === reviewId).map((a) => a.id),
  );
  return set.answers.filter((answer) => assignmentIds.has(answer.assignmentId));
};

describe('addSampleData', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('builds 4 Closed reviews and 1 Open one owned by the loader and marked as sample', async () => {
    const { result, set } = await run();
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 5, peopleCount: 6 } });
    expect(set.reviews).toHaveLength(5);
    expect(closedOf(set).map((review) => review.name)).toEqual([
      'Sample – Q2 2027',
      'Sample – Oct–Dec 2026',
      'Sample – Jul–Oct 2026',
      'Sample – Q3 2026',
    ]);
    for (const review of closedOf(set)) {
      expect(review).toMatchObject({ createdBy: LOADER, isSample: true, closedAt: NOW });
      expect(
        review.windowOpens >= review.periodFrom && review.windowCloses <= review.periodTo,
      ).toBe(true);
    }
    expect(openOf(set)).toMatchObject({
      name: 'Sample – In progress',
      createdBy: LOADER,
      isSample: true,
      windowOpens: '2027-04-01',
      windowCloses: '2027-05-01',
    });
  });

  it('adds the loader as participant of the 5 reviews when not in the team, with the chosen team and no manager', async () => {
    const { set } = await run();
    for (const review of set.reviews) {
      const forReview = set.participants.filter((p) => p.reviewId === review.id);
      // Only a new joiner (a story) can be missing from an old review: 6 people, at most 1 fewer.
      expect(forReview.length).toBeGreaterThanOrEqual(5);
      expect(forReview.find((p) => p.accountId === LOADER)?.teamId).toBe('team-1');
    }
    expect(set.participants.every((p) => p.managerAccountId === undefined)).toBe(true);
  });

  it('does not duplicate the loader when they belong to the team', async () => {
    const { result } = await run({}, 'acc-a');
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 5, peopleCount: 5 } });
  });

  it('takes the first people in a stable order when the team is over the cap, keeping the loader', async () => {
    const members = Array.from({ length: 20 }, (_, i) => `acc-${String(i).padStart(2, '0')}`);
    const { result, set } = await run({
      directory: directory(members),
      reader: allPeriods([...members, LOADER]),
    });
    expect(result).toEqual({
      ok: true,
      value: { reviewsCreated: 5, peopleCount: SAMPLE_MAX_PEOPLE },
    });
    const ids = set.participants
      .filter((p) => p.reviewId === openOf(set).id)
      .map((p) => p.accountId);
    expect(ids).toContain(LOADER);
    expect(ids.filter((id) => id !== LOADER)).toEqual(members.slice(0, SAMPLE_MAX_PEOPLE - 1));
  });

  it('reads signals once, keeps the limit of 3 and the Same team fallback in the 5 reviews', async () => {
    const { set, findCollaborators } = await run();
    expect(findCollaborators).toHaveBeenCalledTimes(6);
    for (const review of set.reviews) {
      const peers = set.assignments.filter((a) => a.reviewId === review.id && a.type === 'PEER');
      const load = new Map<string, number>();
      for (const peer of peers) load.set(peer.reviewerId, (load.get(peer.reviewerId) ?? 0) + 1);
      expect(Math.max(...load.values())).toBeLessThanOrEqual(3);
      expect(peers.every((p) => p.reason === 'Same team')).toBe(true);
      expect(peers.every((p) => p.peerLabel !== undefined)).toBe(true);
    }
    // Reviews with the same participants share the same pairs (no different pairings).
    const pairs = (id: string) =>
      set.assignments
        .filter((a) => a.reviewId === id)
        .map((a) => `${a.revieweeId}|${a.reviewerId}|${a.type}`)
        .sort();
    const people = (id: string) =>
      set.participants
        .filter((p) => p.reviewId === id)
        .map((p) => p.accountId)
        .sort()
        .join();
    for (const review of set.reviews) {
      if (people(review.id) === people(openOf(set).id)) {
        expect(pairs(review.id)).toEqual(pairs(openOf(set).id));
      }
    }
  });

  it('redraws the peer labels per review, so no label maps to one account in every review (D-03)', async () => {
    const { set } = await run();
    const labelMap = (reviewId: string): string =>
      JSON.stringify(
        set.assignments
          .filter((a) => a.reviewId === reviewId && a.type === 'PEER')
          .map((a) => [a.revieweeId, a.reviewerId, a.peerLabel])
          .sort(),
      );
    expect(new Set(set.reviews.map((review) => labelMap(review.id))).size).toBeGreaterThan(1);
  });

  it('reads the evidence of everyone in ONE call over the whole span, not once per period', async () => {
    const { reader } = await run();
    expect(reader.readActivity).toHaveBeenCalledTimes(1);
    const [first] = reader.readActivity.mock.calls;
    expect(first![0]).toMatchObject({ from: '2026-04-03', to: '2027-04-01' });
    expect(first![0].subjectAccountIds).toHaveLength(6);
  });

  it('submits every assignment of the Closed reviews and none of the Open one, which has no answers', async () => {
    const { set } = await run();
    const open = openOf(set);
    const openAssignments = set.assignments.filter((a) => a.reviewId === open.id);
    expect(openAssignments.every((a) => a.status === 'NOT_STARTED')).toBe(true);
    const openIds = new Set(openAssignments.map((a) => a.id));
    expect(set.answers.some((a) => openIds.has(a.assignmentId))).toBe(false);
    for (const review of closedOf(set)) {
      const assignments = set.assignments.filter((a) => a.reviewId === review.id);
      expect(assignments.every((a) => a.status === 'SUBMITTED')).toBe(true);
      expect(answersOf(set, review.id)).toHaveLength(assignments.length * 5);
    }
    expect(set.questions.filter((q) => q.reviewId === open.id)).toHaveLength(5);
    expect(set.questions).toHaveLength(25);
  });

  it('stamps the answers of each Closed review at noon of the day its window closed', async () => {
    const { set } = await run();
    for (const review of closedOf(set)) {
      const stamps = new Set(answersOf(set, review.id).map((answer) => answer.updatedAt));
      expect(stamps).toEqual(new Set([`${review.windowCloses}T12:00:00.000Z`]));
    }
  });

  it('queues summaries for the 4 Closed reviews, in order, and not for the Open one', async () => {
    const { set, enqueueSummaries } = await run();
    expect(enqueueSummaries.mock.calls.map(([id]) => id)).toEqual(closedOf(set).map((r) => r.id));
  });

  it('stops queueing after 20 seconds and still returns ok', async () => {
    let elapsed = 0;
    const enqueueSummaries = jest.fn(async () => {
      elapsed = SAMPLE_ENQUEUE_DEADLINE_MS + 1;
    });
    const { result } = await run({
      clock: { now: () => new Date(Date.parse(NOW) + elapsed).toISOString() },
      enqueueSummaries,
    });
    expect(result.ok).toBe(true);
    expect(enqueueSummaries).toHaveBeenCalledTimes(1);
  });

  it('queues nothing when the 20 seconds are already gone before the first review', async () => {
    let calls = 0;
    const { result, enqueueSummaries } = await run({
      clock: { now: () => new Date(Date.parse(NOW) + (calls++ === 0 ? 0 : 25_000)).toISOString() },
    });
    expect(result.ok).toBe(true);
    expect(enqueueSummaries).not.toHaveBeenCalled();
  });

  it('still succeeds when queueing summaries fails', async () => {
    const { dependencies } = setup({
      enqueueSummaries: async () => Promise.reject(new Error('queue')),
    });
    const result = await addSampleData(
      { actorAccountId: LOADER, teamIds: ['team-1'] },
      dependencies,
    );
    expect(result.ok).toBe(true);
  });

  it('removes the 5 reviews it wrote and returns INTERNAL_ERROR when writing fails', async () => {
    const { samples, dependencies } = setup();
    samples.insertSet = async () => {
      throw new Error('write acc-secret');
    };
    const result = await addSampleData(
      { actorAccountId: LOADER, teamIds: ['team-1'] },
      dependencies,
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(samples.removed).toHaveLength(1);
    expect(samples.removed[0]).toHaveLength(5);
    expect(JSON.stringify(result)).not.toContain('acc-secret');
  });

  it('writes nothing when signals fail', async () => {
    const { samples, dependencies } = setup({
      collaborators: { findCollaborators: async () => Promise.reject(new Error('graph')) },
    });
    const result = await addSampleData(
      { actorAccountId: LOADER, teamIds: ['team-1'] },
      dependencies,
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(samples.sets).toHaveLength(0);
    expect(samples.removed).toHaveLength(0);
  });

  it('creates a brand new set on every call, never reading what exists', async () => {
    const { samples, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamIds: ['team-1'] }, dependencies);
    await addSampleData({ actorAccountId: LOADER, teamIds: ['team-1'] }, dependencies);
    const [first, second] = samples.sets;
    const ids = (set: typeof first) => new Set(set!.reviews.map((r) => r.id));
    expect([...ids(second)].some((id) => ids(first).has(id))).toBe(false);
  });

  it('rejects a team with fewer than 4 people, an unknown team and a bad payload', async () => {
    const small = setup({ directory: directory(['a', 'b', 'c']) });
    expect(
      await addSampleData({ actorAccountId: LOADER, teamIds: ['team-1'] }, small.dependencies),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    const { dependencies, samples } = setup();
    expect(
      await addSampleData({ actorAccountId: LOADER, teamIds: ['nope'] }, dependencies),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(
      await addSampleData({ actorAccountId: LOADER, teamIds: 42 }, dependencies),
    ).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(samples.sets).toHaveLength(0);
  });

  it('degrades to ratings 2 to 4 without evidence when the source fails', async () => {
    const { samples, dependencies } = setup({
      reader: { readActivity: async () => Promise.reject(new Error('jira')) },
    });
    const result = await addSampleData(
      { actorAccountId: LOADER, teamIds: ['team-1'] },
      dependencies,
    );
    expect(result.ok).toBe(true);
    const set = samples.sets[0]!;
    expect(set.evidence).toEqual([]);
    expect(set.answers.every((a) => a.rating >= 2 && a.rating <= 4)).toBe(true);
  });

  it('every answer rated 1 or 5 carries evidence of that period', async () => {
    const { set } = await run();
    const evidenceOf = (answerId: string) => set.evidence.filter((e) => e.answerId === answerId);
    let extremes = 0;
    for (const answer of set.answers.filter((a) => a.rating === 1 || a.rating === 5)) {
      extremes += 1;
      expect(evidenceOf(answer.id).length).toBeGreaterThanOrEqual(1);
    }
    expect(extremes).toBeGreaterThan(0);
  });

  it('attaches to each review only the evidence with activity in its period', async () => {
    const { set } = await run();
    const keyOf = (url: string): number => Number(url.slice(-1));
    for (const [k, review] of closedOf(set).entries()) {
      const answerIds = new Set(answersOf(set, review.id).map((a) => a.id));
      const items = set.evidence.filter((e) => answerIds.has(e.answerId));
      expect(items.length).toBeGreaterThan(0);
      expect(items.every((e) => keyOf(e.url) === k)).toBe(true);
    }
  });

  it('a period without evidence gets ratings 2 to 4 and none, while recent ones keep 1 to 5', async () => {
    const onlyRecent = fakeReader(
      Object.fromEntries([...MEMBERS, LOADER].map((id) => [id, [candidate(`MC-${id.slice(-1)}`)]])),
    );
    const { set } = await run({ reader: onlyRecent });
    const [recent, ...older] = closedOf(set);
    expect(answersOf(set, recent!.id).some((a) => a.rating === 1 || a.rating === 5)).toBe(true);
    for (const review of older) {
      const answers = answersOf(set, review.id);
      expect(answers.every((a) => a.rating >= 2 && a.rating <= 4)).toBe(true);
      const ids = new Set(answers.map((a) => a.id));
      expect(set.evidence.some((e) => ids.has(e.answerId))).toBe(false);
    }
  });

  it('the average rating rises from the oldest period to the most recent', async () => {
    const members = Array.from({ length: 12 }, (_, i) => `acc-${String.fromCharCode(97 + i)}`);
    const { set } = await run({
      directory: directory(members),
      reader: allPeriods([...members, LOADER]),
      random: lcg(7),
    });
    const average = (reviewId: string): number => {
      const answers = answersOf(set, reviewId);
      return answers.reduce((sum, a) => sum + a.rating, 0) / answers.length;
    };
    const [k0, , , k3] = closedOf(set).map((review) => average(review.id));
    expect(k0).toBeGreaterThan(k3!);
  });

  describe('anonymity (D-03)', () => {
    it('responses carry no accountId or assignmentId, with ids from the fixture', async () => {
      const { samples, dependencies } = setup();
      const result = await addSampleData(
        { actorAccountId: LOADER, teamIds: ['team-1'] },
        dependencies,
      );
      assertNoPeerAuthorLeak(result);
      const json = JSON.stringify(result);
      for (const accountId of [...MEMBERS, LOADER]) expect(json).not.toContain(accountId);
      for (const assignment of samples.sets[0]!.assignments)
        expect(json).not.toContain(assignment.id);
    });

    it('logs no accountId when something fails', async () => {
      const { dependencies } = setup({
        collaborators: {
          findCollaborators: async () => Promise.reject(new Error(`failed for ${LOADER}`)),
        },
      });
      await addSampleData({ actorAccountId: LOADER, teamIds: ['team-1'] }, dependencies);
      const logged = JSON.stringify((console.error as jest.Mock).mock.calls);
      expect(logged).not.toContain(LOADER);
    });

    it('comments never name a person', async () => {
      const { samples, dependencies } = setup();
      await addSampleData({ actorAccountId: LOADER, teamIds: ['team-1'] }, dependencies);
      for (const answer of samples.sets[0]!.answers) {
        expect(answer.comment ?? '').not.toMatch(/acc-|Name /);
      }
    });
  });
});
