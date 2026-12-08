import type { CollaborationSignalsGateway } from '../../../../assignment/domain/ports';
import { assertNoPeerAuthorLeak } from '../../../../shared/anonymity';
import { addSampleData, type AddSampleDataDependencies } from '../addSampleData';
import {
  MEMBERS,
  NOW,
  candidate,
  cyclingRandom,
  directory,
  fakeRepository,
  jiraSource,
  sequentialIds,
} from '../__fixtures__/sampleFakes';

const LOADER = 'acc-loader';

const setup = (overrides: Partial<AddSampleDataDependencies> = {}) => {
  const samples = fakeRepository();
  const findCollaborators = jest.fn(async () => []);
  const collaborators: CollaborationSignalsGateway = { findCollaborators };
  const enqueueSummaries = jest.fn(async () => 3);
  const dependencies: AddSampleDataDependencies = {
    directory: directory(),
    collaborators,
    ids: sequentialIds(),
    random: cyclingRandom(),
    clock: { now: () => NOW },
    samples,
    sources: [
      jiraSource(Object.fromEntries([...MEMBERS, LOADER].map((id) => [id, [candidate("MC-" + id.length + id.charCodeAt(id.length - 1))]]))),
    ],
    filterByPeriod: (items) => items,
    enqueueSummaries,
    ...overrides,
  };
  return { samples, findCollaborators, enqueueSummaries, dependencies };
};

describe('addSampleData', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('builds a Closed and an Open review owned by the loader and marked as sample', async () => {
    const { samples, dependencies } = setup();
    const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 2, peopleCount: 6 } });
    const [closed, open] = samples.sets[0]!.reviews;
    expect(closed).toMatchObject({
      status: 'CLOSED',
      name: 'Sample – Platform – Last quarter',
      createdBy: LOADER,
      isSample: true,
      periodFrom: '2027-01-01',
      periodTo: '2027-04-01',
      closedAt: NOW,
    });
    expect(open).toMatchObject({
      status: 'OPEN',
      name: 'Sample – Platform – In progress',
      createdBy: LOADER,
      isSample: true,
      windowOpens: '2027-04-01',
      windowCloses: '2027-05-01',
    });
    expect(closed!.windowOpens >= closed!.periodFrom && closed!.windowCloses <= closed!.periodTo).toBe(true);
  });

  it('adds the loader as participant when not in the team, with the chosen team and no manager', async () => {
    const { samples, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    const set = samples.sets[0]!;
    const forClosed = set.participants.filter((p) => p.reviewId === set.reviews[0]!.id);
    expect(forClosed).toHaveLength(6);
    expect(forClosed.find((p) => p.accountId === LOADER)?.teamId).toBe('team-1');
    expect(set.participants.every((p) => p.managerAccountId === undefined)).toBe(true);
  });

  it('does not duplicate the loader when they belong to the team', async () => {
    const { dependencies } = setup();
    const result = await addSampleData({ actorAccountId: 'acc-a', teamId: 'team-1' }, dependencies);
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 2, peopleCount: 5 } });
  });

  it('reads signals once, keeps the limit of 3 and the Same team fallback in both reviews', async () => {
    const { samples, findCollaborators, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(findCollaborators).toHaveBeenCalledTimes(6);
    const set = samples.sets[0]!;
    const [closed, open] = set.reviews;
    for (const review of [closed!, open!]) {
      const peers = set.assignments.filter((a) => a.reviewId === review.id && a.type === 'PEER');
      const load = new Map<string, number>();
      for (const peer of peers) load.set(peer.reviewerId, (load.get(peer.reviewerId) ?? 0) + 1);
      expect(Math.max(...load.values())).toBeLessThanOrEqual(3);
      expect(peers.every((p) => p.reason === 'Same team')).toBe(true);
      expect(peers.every((p) => p.peerLabel !== undefined)).toBe(true);
    }
    const key = (a: { revieweeId: string; reviewerId: string; peerLabel?: string }) =>
      `${a.revieweeId}|${a.reviewerId}|${a.peerLabel ?? ''}`;
    const pairs = (id: string) =>
      set.assignments.filter((a) => a.reviewId === id).map(key).sort();
    expect(pairs(open!.id)).toEqual(pairs(closed!.id));
  });

  it('submits every assignment of the Closed review and none of the Open, which has no answers', async () => {
    const { samples, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    const set = samples.sets[0]!;
    const [closed, open] = set.reviews;
    const closedAssignments = set.assignments.filter((a) => a.reviewId === closed!.id);
    const openAssignments = set.assignments.filter((a) => a.reviewId === open!.id);
    expect(closedAssignments.every((a) => a.status === 'SUBMITTED')).toBe(true);
    expect(openAssignments.every((a) => a.status === 'NOT_STARTED')).toBe(true);
    const openIds = new Set(openAssignments.map((a) => a.id));
    expect(set.answers.some((a) => openIds.has(a.assignmentId))).toBe(false);
    expect(set.answers.length).toBe(closedAssignments.length * 5);
    expect(set.questions.filter((q) => q.reviewId === closed!.id)).toHaveLength(5);
    expect(set.questions.filter((q) => q.reviewId === open!.id)).toHaveLength(5);
  });

  it('queues summaries only for the Closed review', async () => {
    const { samples, enqueueSummaries, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(enqueueSummaries).toHaveBeenCalledTimes(1);
    expect(enqueueSummaries).toHaveBeenCalledWith(samples.sets[0]!.reviews[0]!.id);
  });

  it('still succeeds when queueing summaries fails', async () => {
    const { dependencies } = setup({ enqueueSummaries: async () => Promise.reject(new Error('queue')) });
    const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(result.ok).toBe(true);
  });

  it('removes what it wrote and returns INTERNAL_ERROR when writing fails', async () => {
    const { samples, dependencies } = setup();
    samples.insertSet = async () => {
      throw new Error('write acc-secret');
    };
    const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(samples.removed).toHaveLength(1);
    expect(samples.removed[0]).toHaveLength(2);
    expect(JSON.stringify(result)).not.toContain('acc-secret');
  });

  it('writes nothing when signals fail', async () => {
    const { samples, dependencies } = setup({
      collaborators: { findCollaborators: async () => Promise.reject(new Error('graph')) },
    });
    const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(samples.sets).toHaveLength(0);
    expect(samples.removed).toHaveLength(0);
  });

  it('creates a brand new set on every call, never reading what exists', async () => {
    const { samples, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    const [first, second] = samples.sets;
    const ids = (set: typeof first) => new Set(set!.reviews.map((r) => r.id));
    expect([...ids(second)].some((id) => ids(first).has(id))).toBe(false);
  });

  it('rejects a team with fewer than 4 people, an unknown team and a bad payload', async () => {
    const small = setup({ directory: directory(['a', 'b', 'c']) });
    expect(await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, small.dependencies)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    const { dependencies, samples } = setup();
    expect(await addSampleData({ actorAccountId: LOADER, teamId: 'nope' }, dependencies)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(
      await addSampleData({ actorAccountId: LOADER, teamId: 42 as unknown as string }, dependencies),
    ).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(samples.sets).toHaveLength(0);
  });

  it('degrades to ratings 2 to 4 without evidence when the source fails', async () => {
    const { samples, dependencies } = setup({
      sources: [
        { ...jiraSource({}), searchItems: async () => Promise.reject(new Error('jira')) },
      ],
    });
    const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    expect(result.ok).toBe(true);
    const set = samples.sets[0]!;
    expect(set.evidence).toEqual([]);
    expect(set.answers.every((a) => a.rating >= 2 && a.rating <= 4)).toBe(true);
  });

  it('every peer answer rated 1 or 5 carries evidence', async () => {
    const { samples, dependencies } = setup();
    await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
    const set = samples.sets[0]!;
    const peerIds = new Set(set.assignments.filter((a) => a.type === 'PEER').map((a) => a.id));
    for (const answer of set.answers.filter((a) => peerIds.has(a.assignmentId) && [1, 5].includes(a.rating))) {
      expect(set.evidence.some((e) => e.answerId === answer.id)).toBe(true);
    }
  });

  describe('anonymity (D-03)', () => {
    it('responses carry no accountId or assignmentId, with ids from the fixture', async () => {
      const { samples, dependencies } = setup();
      const result = await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
      assertNoPeerAuthorLeak(result);
      const json = JSON.stringify(result);
      for (const accountId of [...MEMBERS, LOADER]) expect(json).not.toContain(accountId);
      for (const assignment of samples.sets[0]!.assignments) expect(json).not.toContain(assignment.id);
    });

    it('logs no accountId when something fails', async () => {
      const { dependencies } = setup({
        collaborators: { findCollaborators: async () => Promise.reject(new Error(`failed for ${LOADER}`)) },
      });
      await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
      const logged = JSON.stringify((console.error as jest.Mock).mock.calls);
      expect(logged).not.toContain(LOADER);
    });

    it('comments never name a person', async () => {
      const { samples, dependencies } = setup();
      await addSampleData({ actorAccountId: LOADER, teamId: 'team-1' }, dependencies);
      for (const answer of samples.sets[0]!.answers) {
        expect(answer.comment ?? '').not.toMatch(/acc-|Name /);
      }
    });
  });
});
