import type { TeamMemberEntry } from '../../../../participant/domain/ports';
import { balanceSampleTeams } from '../balanceSampleTeams';

const membersOf = (teams: Record<string, readonly string[]>): TeamMemberEntry[] =>
  Object.entries(teams).flatMap(([teamId, accountIds]) =>
    accountIds.map((accountId) => ({ accountId, displayName: accountId, teamId })),
  );

const balance = (teams: Record<string, readonly string[]>, teamIds = Object.keys(teams)) => {
  const members = membersOf(teams);
  return balanceSampleTeams(members, teamIds);
};

const sizes = (result: ReadonlyMap<string, readonly string[]>) =>
  Object.fromEntries([...result].map(([teamId, people]) => [teamId, people.length]));

describe('balanceSampleTeams', () => {
  it('leaves disjoint teams of 3 or more as they are', () => {
    const result = balance({ a: ['a1', 'a2', 'a3'], b: ['b1', 'b2', 'b3', 'b4'] });
    expect(sizes(result)).toEqual({ a: 3, b: 4 });
  });

  it('moves shared people into a short team when the other team can spare them', () => {
    const result = balance({
      a: ['a1', 'a2', 'a3', 'a4', 's1', 's2'],
      b: ['b1', 's1', 's2'],
    });
    expect(Object.values(sizes(result)).every((size) => size >= 3)).toBe(true);
    const all = [...result.values()].flat();
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(7);
  });

  it('with heavily shared teams keeps only teams of 3 or more, each person once', () => {
    // 9 people in 4 overlapping teams, as on a small site.
    const teams = {
      legal: ['p1', 'p2', 'p3', 'p4'],
      marketing: ['p4', 'p5', 'p6', 'p7'],
      mobile: ['p1', 'p2', 'p5', 'p6', 'p7', 'p8', 'p9'],
      people: ['p3', 'p8', 'p9', 'p4'],
    };
    const result = balance(teams);
    const kept = sizes(result);
    expect(Object.values(kept).every((size) => size >= 3)).toBe(true);
    // 9 people cannot give 4 teams 3 each; 3 teams can, and use all 9.
    expect(Object.keys(kept)).toHaveLength(3);
    expect(Object.values(kept).reduce((sum, size) => sum + size, 0)).toBe(9);
    const all = [...result.values()].flat();
    expect(new Set(all).size).toBe(all.length);
    for (const [teamId, people] of result) {
      for (const person of people) expect(teams[teamId as keyof typeof teams]).toContain(person);
    }
  });

  it('leaves out a team that cannot reach 3 and the people only in it', () => {
    const result = balance({ a: ['a1', 'a2', 'a3', 'a4'], b: ['b1', 'b2'] });
    expect([...result.keys()]).toEqual(['a']);
    expect(result.get('a')).toEqual(['a1', 'a2', 'a3', 'a4']);
  });

  it('keeps the order of choice', () => {
    const result = balance({ b: ['b1', 'b2', 'b3'], a: ['a1', 'a2', 'a3'] }, ['b', 'a']);
    expect([...result.keys()]).toEqual(['b', 'a']);
  });

  it('gives the people of a left-out team to another of their teams', () => {
    const same = ['p1', 'p2', 'p3', 'p4'];
    const result = balance({ a: same, b: same, c: same });
    expect(Object.values(sizes(result)).reduce((sum, size) => sum + size, 0)).toBe(4);
    expect(Object.values(sizes(result)).every((size) => size >= 3)).toBe(true);
  });

  it('over many random overlapping selections: kept teams have 3+, own members only, each person once', () => {
    let seed = 7;
    const next = (): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let run = 0; run < 300; run += 1) {
      const pool = Array.from({ length: 4 + Math.floor(next() * 20) }, (_, i) => `p${i}`);
      const teamCount = 1 + Math.floor(next() * 5);
      const teams = Object.fromEntries(
        Array.from({ length: teamCount }, (_, t) => [`t${t}`, pool.filter(() => next() < 0.35)]),
      );
      const result = balance(teams);
      const all = [...result.values()].flat();
      expect(new Set(all).size).toBe(all.length);
      for (const [teamId, people] of result) {
        expect(people.length).toBeGreaterThanOrEqual(3);
        for (const person of people) expect(teams[teamId]).toContain(person);
      }
      // A team with 3+ members of its own that nobody else claims is never left out.
      for (const [teamId, people] of Object.entries(teams)) {
        const own = people.filter((p) =>
          Object.entries(teams).every(([id, ps]) => id === teamId || !ps.includes(p)),
        );
        if (own.length >= 3) expect(result.has(teamId)).toBe(true);
      }
    }
  });
});
