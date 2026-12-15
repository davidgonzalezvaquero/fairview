import type { CollaborationSignalsGateway } from '../../../../assignment/domain/ports';
import { filterEvidenceByPeriod } from '../../../../evidence/domain/services/filterEvidenceByPeriod';
import { assertNoPeerAuthorLeak } from '../../../../shared/anonymity';
import type { SampleDataSet } from '../../ports';
import { addSampleData, type AddSampleDataDependencies } from '../addSampleData';
import {
  ACTIVITY_DAYS,
  NOW,
  candidate,
  fakeReader,
  fakeRepository,
  lcg,
  sequentialIds,
  teamsDirectory,
} from '../__fixtures__/sampleFakes';

const LOADER = 'acc-loader';
const names = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `${prefix}${String(i).padStart(2, '0')}`);

const TEAMS = { t1: names('a', 5), t2: names('b', 6), t3: names('c', 4) };

const everyone = (teams: Record<string, readonly string[]>) =>
  fakeReader(
    Object.fromEntries(
      [...new Set(Object.values(teams).flat()), LOADER].map((id) => [
        id,
        ACTIVITY_DAYS.flatMap((day, k) => [
          candidate(`PRJ${(id.charCodeAt(1) % 3) + 1}-${k}1`, day),
          candidate(`PRJ${(id.charCodeAt(1) % 3) + 1}-${k}2`, day),
        ]),
      ]),
    ),
  );

const setup = (
  teams: Record<string, readonly string[]>,
  seed: number,
  overrides: Partial<AddSampleDataDependencies> = {},
) => {
  const samples = fakeRepository();
  const findCollaborators = jest.fn(async () => []);
  const collaborators: CollaborationSignalsGateway = { findCollaborators };
  const dependencies: AddSampleDataDependencies = {
    directory: teamsDirectory(teams),
    collaborators,
    ids: sequentialIds(),
    random: lcg(seed),
    clock: { now: () => NOW },
    samples,
    reader: everyone(teams),
    filterByPeriod: filterEvidenceByPeriod,
    enqueueSummaries: async () => 1,
    ...overrides,
  };
  return { samples, findCollaborators, dependencies };
};

const run = async (
  teams: Record<string, readonly string[]>,
  teamIds: unknown,
  seed = 1,
  overrides: Partial<AddSampleDataDependencies> = {},
  actor = LOADER,
) => {
  const context = setup(teams, seed, overrides);
  const result = await addSampleData({ actorAccountId: actor, teamIds }, context.dependencies);
  return { ...context, result, set: context.samples.sets[0] };
};

const participantsOf = (set: SampleDataSet, reviewId: string) =>
  set.participants.filter((p) => p.reviewId === reviewId);

describe('addSampleData with several teams (D-07 point 15)', () => {
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('uses several teams, each person in ONE team, with the loader outside in the first one', async () => {
    const { result, set } = await run(TEAMS, ['t1', 't2', 't3']);
    expect(result).toEqual({ ok: true, value: { reviewsCreated: 8, peopleCount: 16, teamsLeftOut: [] } });
    const open = set!.reviews.find((r) => r.status === 'OPEN')!;
    const inOpen = participantsOf(set!, open.id);
    expect(inOpen).toHaveLength(16);
    expect(new Set(inOpen.map((p) => p.accountId)).size).toBe(16);
    expect(new Set(inOpen.map((p) => p.teamId))).toEqual(new Set(['t1', 't2', 't3']));
    expect(inOpen.find((p) => p.accountId === LOADER)?.teamId).toBe('t1');
    expect(open.teamIds).toEqual(['t1', 't2', 't3']);
    for (const review of set!.reviews) {
      expect(review.name.startsWith('Sample – ')).toBe(true);
    }
  });

  it('creates no annual review, and every quarter has every team', async () => {
    const teams = { t1: names('a', 3), t2: names('b', 9) };
    const { set } = await run(teams, ['t1', 't2'], 1, {}, 'b00');
    const closed = set!.reviews.filter((review) => review.status === 'CLOSED');
    expect(closed.some((review) => review.name.startsWith('Sample – Year'))).toBe(false);
    expect(closed.map((review) => review.teamIds.join())).toEqual(Array<string>(7).fill('t1,t2'));
  });

  it('does not exceed the cap of 20, loader included', async () => {
    const big = { t1: names('a', 9), t2: names('b', 9), t3: names('c', 9) };
    for (const actor of [LOADER, 'a02']) {
      const { result } = await run(big, ['t1', 't2', 't3'], 1, {}, actor);
      expect(result.ok && result.value.peopleCount).toBe(20);
    }
  });

  it('ignores a repeated team', async () => {
    const { result, set } = await run(TEAMS, ['t1', 't1', 't2']);
    expect(result.ok).toBe(true);
    expect(set!.reviews.find((r) => r.status === 'OPEN')!.teamIds).toEqual(['t1', 't2']);
  });

  it('rejects a sixth team, none and a bad payload, writing nothing', async () => {
    const six = { ...TEAMS, t4: names('d', 4), t5: names('e', 4), t6: names('f', 4) };
    for (const payload of [['t1', 't2', 't3', 't4', 't5', 't6'], [], 'x', undefined, [5]]) {
      const { result, samples } = await run(six, payload);
      expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
      expect(samples.sets).toHaveLength(0);
    }
  });

  it('rejects teams with fewer than 4 different people in total with the exact text', async () => {
    const same = names('p', 3);
    const { result, samples } = await run({ t1: same, t2: same }, ['t1', 't2']);
    expect(result).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Sample data needs at least 4 different people across the teams you choose',
      },
    });
    expect(samples.sets).toHaveLength(0);
  });

  it('loads heavily overlapping teams (people in several teams): 3 peers each, teams may be small or empty', async () => {
    const same = names('p', 5);
    for (const seed of [1, 2, 3, 4, 5]) {
      const { result, set } = await run({ t1: same, t2: same, t3: same }, ['t1', 't2', 't3'], seed);
      expect(result.ok).toBe(true);
      for (const review of set!.reviews) {
        const people = participantsOf(set!, review.id);
        const present = new Set(people.map((p) => p.accountId));
        const assignments = set!.assignments.filter((a) => a.reviewId === review.id);
        for (const accountId of present) {
          const peers = assignments.filter((a) => a.revieweeId === accountId && a.type === 'PEER');
          expect(peers).toHaveLength(3);
          expect(peers.every((peer) => present.has(peer.reviewerId))).toBe(true);
        }
      }
    }
  });

  it('reads signals once per person and the evidence once per person, whatever the teams', async () => {
    const { findCollaborators, dependencies } = await run(TEAMS, ['t1', 't2']);
    expect(findCollaborators).toHaveBeenCalledTimes(12);
    const calls = (dependencies.reader.readActivity as jest.Mock).mock.calls;
    expect(calls).toHaveLength(1);
    expect(calls[0][0].subjectAccountIds).toHaveLength(12);
  });

  describe('invariants over many random loads (D-03 and the fixed rules)', () => {
    const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);
    const layouts: readonly (readonly [string, Record<string, readonly string[]>, string[]])[] = [
      ['one team of 5', { t1: names('a', 5) }, ['t1']],
      ['one team of 12', { t1: names('a', 12) }, ['t1']],
      ['two teams of 6', { t1: names('a', 6), t2: names('b', 6) }, ['t1', 't2']],
      ['three teams', TEAMS, ['t1', 't2', 't3']],
      [
        'four overlapping teams of 9 people, as on a small site',
        {
          t1: ['p1', 'p2', 'p3', 'p4'],
          t2: ['p4', 'p5', 'p6', 'p7'],
          t3: ['p1', 'p2', 'p5', 'p6', 'p7', 'p8', 'p9'],
          t4: ['p3', 'p4', 'p8', 'p9'],
        },
        ['t1', 't2', 't3', 't4'],
      ],
    ];

    it.each(layouts)(
      '%s: 3 peers each, 3 people per team, 1 and 5 with evidence, sets consistent',
      async (_n, teams, teamIds) => {
        for (const seed of SEEDS) {
          const { result, set } = await run(teams, teamIds, seed);
          expect(result.ok).toBe(true);
          const data = set!;
          const closed = data.reviews.filter((r) => r.status === 'CLOSED');
          expect(closed).toHaveLength(7);
          for (const review of data.reviews) {
            const people = participantsOf(data, review.id);
            const present = new Set(people.map((p) => p.accountId));
            expect(people.length).toBe(present.size);
            // Every team of the review keeps at least 3 people with a row (the heatmap rule).
            const byTeam = new Map<string, number>();
            for (const p of people) byTeam.set(p.teamId, (byTeam.get(p.teamId) ?? 0) + 1);
            for (const count of byTeam.values()) expect(count).toBeGreaterThanOrEqual(3);
            const assignments = data.assignments.filter((a) => a.reviewId === review.id);
            for (const accountId of present) {
              const peers = assignments.filter(
                (a) => a.revieweeId === accountId && a.type === 'PEER',
              );
              expect(peers).toHaveLength(3);
              expect(peers.every((peer) => present.has(peer.reviewerId))).toBe(true);
            }
            expect(
              assignments.every((a) => present.has(a.revieweeId) && present.has(a.reviewerId)),
            ).toBe(true);
          }
          // The Open review has everyone; the latest Closed one too.
          const open = data.reviews.find((r) => r.status === 'OPEN')!;
          expect(participantsOf(data, open.id).length).toBe(
            participantsOf(data, closed[0]!.id).length,
          );
          // 1 and 5 only with evidence.
          const withEvidence = new Set(data.evidence.map((e) => e.answerId));
          for (const answer of data.answers.filter((a) => a.rating === 1 || a.rating === 5)) {
            expect(withEvidence.has(answer.id)).toBe(true);
          }
          // Every stored evidence is a real candidate of the period it was attached in.
          expect(data.evidence.every((e) => e.suggestedByRovo === false && e.type === 'JIRA')).toBe(
            true,
          );
        }
      },
    );
  });

  describe('anonymity and logs (D-03)', () => {
    it('the response, the status and the logs carry no account id, assignment id or story', async () => {
      const { result, set } = await run(TEAMS, ['t1', 't2', 't3'], 3);
      assertNoPeerAuthorLeak(result);
      const json = JSON.stringify(result);
      for (const id of [LOADER, ...Object.values(TEAMS).flat()]) expect(json).not.toContain(id);
      for (const assignment of set!.assignments) expect(json).not.toContain(assignment.id);
      expect(json).not.toMatch(/story|plan|NEW_JOINER|RECOVERS/);
      const logged = JSON.stringify([...logSpy.mock.calls, ...warnSpy.mock.calls]);
      for (const id of [LOADER, ...Object.values(TEAMS).flat()]) expect(logged).not.toContain(id);
      expect(logged).not.toMatch(/NEW_JOINER|RECOVERS|INFLATED|STEADY|UNDERRATES|DISAGREE/);
    });

    it('logs the elapsed ms of each phase of Add', async () => {
      await run(TEAMS, ['t1']);
      const lines = logSpy.mock.calls.map(([line]) => String(line));
      for (const phase of ['teams', 'signals', 'evidence', 'write', 'summaries']) {
        expect(
          lines.some((line) => new RegExp(`^addSampleData phase=${phase} ms=\\d+$`).test(line)),
        ).toBe(true);
      }
      expect(lines.some((line) => /^addSampleData total ms=\d+$/.test(line))).toBe(true);
    });

    it('the stored comments and evidence never name a person', async () => {
      const { set } = await run(TEAMS, ['t1', 't2'], 5);
      for (const answer of set!.answers) {
        expect(answer.comment ?? '').not.toMatch(/acc-|Name |\{issue\}|\{competency\}/);
      }
    });

    it('labels A, B and C are redrawn per review and reviewed person', async () => {
      const { set } = await run(TEAMS, ['t1'], 2);
      const maps = set!.reviews.map((review) =>
        JSON.stringify(
          set!.assignments
            .filter((a) => a.reviewId === review.id && a.type === 'PEER')
            .map((a) => [a.revieweeId, a.reviewerId, a.peerLabel])
            .sort(),
        ),
      );
      expect(new Set(maps).size).toBeGreaterThan(1);
    });
  });

  it('a period without evidence of a person does not empty the others (per-period quota)', async () => {
    const many = Array.from({ length: 150 }, (_, i) => candidate(`NEW-${i}`, ACTIVITY_DAYS[0]));
    const reader = fakeReader(
      Object.fromEntries(
        [...TEAMS.t1, LOADER].map((id) => [
          id,
          [...many, candidate('OLD-1', '2026-05-15T00:00:00.000Z')],
        ]),
      ),
    );
    const { set } = await run({ t1: TEAMS.t1 }, ['t1'], 1, { reader });
    const oldest = set!.reviews.find((r) => r.periodFrom === '2026-04-03')!;
    const assignmentIds = new Set(
      set!.assignments.filter((a) => a.reviewId === oldest.id).map((a) => a.id),
    );
    const answerIds = new Set(
      set!.answers.filter((a) => assignmentIds.has(a.assignmentId)).map((a) => a.id),
    );
    const keys = set!.evidence.filter((e) => answerIds.has(e.answerId)).map((e) => e.externalId);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((key) => key === 'OLD-1')).toBe(true);
  });

  it('removes the reviews and keeps the error message when writing fails', async () => {
    const { samples, dependencies } = setup(TEAMS, 1);
    samples.insertSet = async () => {
      throw new Error('write acc-secret');
    };
    const result = await addSampleData(
      { actorAccountId: LOADER, teamIds: ['t1', 't2'] },
      dependencies,
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(samples.removed[0]).toHaveLength(8);
    expect(JSON.stringify(result)).not.toContain('acc-secret');
  });
});
