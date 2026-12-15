import { SAMPLE_MAX_TEAMS } from '../../sampleConstants';
import { resolveSampleTeams } from '../resolveSampleTeams';
import { teamsDirectory } from '../__fixtures__/sampleFakes';

const people = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `${prefix}${i}`);

const directoryOf = (teams: Record<string, readonly string[]>) => {
  const directory = teamsDirectory(teams);
  const listTeams = jest.spyOn(directory, 'listTeams');
  const listTeamMembers = jest.spyOn(directory, 'listTeamMembers');
  return { directory, listTeams, listTeamMembers };
};

describe('resolveSampleTeams', () => {
  it('returns the teams in the order of choice, each with its people', async () => {
    const { directory } = directoryOf({ a: people('a', 4), b: people('b', 5) });
    const result = await resolveSampleTeams(['b', 'a'], directory);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.teams.map((team) => [team.id, team.accountIds.length])).toEqual([
      ['b', 5],
      ['a', 4],
    ]);
  });

  it('ignores repeated teams and reads the teams once and the members in one call', async () => {
    const { directory, listTeams, listTeamMembers } = directoryOf({
      a: people('a', 4),
      b: people('b', 4),
    });
    const result = await resolveSampleTeams(['a', 'b', 'a'], directory);
    expect(result.ok && result.value.teams.map((team) => team.id)).toEqual(['a', 'b']);
    expect(listTeams).toHaveBeenCalledTimes(1);
    expect(listTeamMembers).toHaveBeenCalledTimes(1);
    expect(listTeamMembers).toHaveBeenCalledWith(['a', 'b']);
  });

  it.each([
    ['none', []],
    ['not a list', 'a'],
    ['a number', [3]],
    ['a blank id', ['  ']],
    ['an unknown team', ['nope']],
  ])('rejects %s with VALIDATION_ERROR', async (_name, payload) => {
    const { directory } = directoryOf({ a: people('a', 4) });
    expect(await resolveSampleTeams(payload, directory)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it(`rejects more than ${SAMPLE_MAX_TEAMS} teams`, async () => {
    const teams = Object.fromEntries(
      ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => [id, people(id, 4)]),
    );
    const { directory } = directoryOf(teams);
    expect(await resolveSampleTeams(['a', 'b', 'c', 'd', 'e', 'f'], directory)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects one team with fewer than 4 people', async () => {
    const { directory } = directoryOf({ a: people('a', 3) });
    expect(await resolveSampleTeams(['a'], directory)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('puts a shared person in ONE team: first the people of a single team, then the shared ones to the smaller team', async () => {
    const shared = ['s1', 's2'];
    const { directory } = directoryOf({
      a: [...people('a', 3), ...shared],
      b: [...people('b', 4), ...shared],
    });
    const result = await resolveSampleTeams(['a', 'b'], directory);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [a, b] = result.value.teams;
    // a has 3 own people, b has 4: both shared go to a (the smaller) until it is not smaller.
    expect([...(a?.accountIds ?? [])].sort()).toEqual([...people('a', 3), ...shared].sort());
    expect([...(b?.accountIds ?? [])].sort()).toEqual(people('b', 4));
    const all = result.value.teams.flatMap((team) => team.accountIds);
    expect(new Set(all).size).toBe(all.length);
  });

  it('breaks a tie in favour of the team chosen first', async () => {
    const { directory } = directoryOf({
      a: [...people('a', 4), 'x'],
      b: [...people('b', 4), 'x'],
    });
    const result = await resolveSampleTeams(['b', 'a'], directory);
    expect(result.ok && result.value.teams[0]?.accountIds).toContain('x');
  });

  it('accepts heavy overlap of 3 teams with 4 distinct people, leaving out the teams under 3', async () => {
    const same = ['p1', 'p2', 'p3', 'p4'];
    const { directory } = directoryOf({ a: same, b: same, c: same });
    const result = await resolveSampleTeams(['a', 'b', 'c'], directory);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // The plain rule gives 2 / 1 / 1; every team under 3 would be hidden in Insights.
    expect(result.value.teams).toHaveLength(1);
    expect(result.value.leftOutNames).toHaveLength(2);
    expect([...(result.value.teams[0]?.accountIds ?? [])].sort()).toEqual(same);
    const lopsided = directoryOf({ a: same, b: ['p1'], c: ['p2'] });
    const empty = await resolveSampleTeams(['a', 'b', 'c'], lopsided.directory);
    expect(empty.ok && empty.value.teams.flatMap((team) => team.accountIds)).toHaveLength(4);
  });

  it('gives the exact error when the teams together have fewer than 4 different people', async () => {
    const { directory } = directoryOf({ a: ['p1', 'p2', 'p3'], b: ['p1', 'p2', 'p3'] });
    expect(await resolveSampleTeams(['a', 'b'], directory)).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Sample data needs at least 4 different people across the teams you choose',
      },
    });
  });

  it('gives the one-team error text for a single small team', async () => {
    const { directory } = directoryOf({ a: ['p1', 'p2', 'p3'] });
    expect(await resolveSampleTeams(['a'], directory)).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Sample data needs a team with at least 4 people',
      },
    });
  });

  it('is deterministic whatever the order the directory lists the members in', async () => {
    const forward = directoryOf({
      a: [...people('a', 3), 'x', 'y'],
      b: [...people('b', 4), 'x', 'y'],
    });
    const reversed = directoryOf({
      a: [...people('a', 3), 'y', 'x'].reverse(),
      b: [...people('b', 4), 'y', 'x'],
    });
    expect(await resolveSampleTeams(['a', 'b'], forward.directory)).toEqual(
      await resolveSampleTeams(['a', 'b'], reversed.directory),
    );
  });
});
