import type { TeamMemberEntry } from '../ports';

interface Person {
  readonly entry: TeamMemberEntry;
  readonly teams: Set<string>;
}

/**
 * One row per person, in ONE selected team (a participant has a single `teamId` per review).
 * People of a single selected team stay there; shared people, by `accountId`, go to the team
 * (among theirs) with fewest people so far, a tie to the team first in `teamIds`. The result
 * does not depend on the order of `members`. Members of unselected teams are ignored.
 */
export const assignMembersToTeams = (
  members: readonly TeamMemberEntry[],
  teamIds: readonly string[],
): readonly TeamMemberEntry[] => {
  const selected = [...new Set(teamIds)];
  const people = new Map<string, Person>();
  for (const entry of members) {
    if (!selected.includes(entry.teamId)) continue;
    const person = people.get(entry.accountId) ?? { entry, teams: new Set<string>() };
    person.teams.add(entry.teamId);
    people.set(entry.accountId, person);
  }

  const sizes = new Map<string, number>(selected.map((id) => [id, 0]));
  const placed = new Map<string, string>();
  const place = (accountId: string, teamId: string): void => {
    placed.set(accountId, teamId);
    sizes.set(teamId, (sizes.get(teamId) ?? 0) + 1);
  };

  // Sorted by account id so the result never depends on the order of `members`.
  const ordered = [...people].sort(([a], [b]) => a.localeCompare(b));
  const shared: Array<readonly [string, Person]> = [];
  for (const [accountId, person] of ordered) {
    const [onlyTeam] = person.teams;
    if (person.teams.size === 1 && onlyTeam !== undefined) place(accountId, onlyTeam);
    else shared.push([accountId, person]);
  }
  for (const [accountId, person] of shared) {
    const options = selected.filter((id) => person.teams.has(id));
    const target = options.reduce((best, id) =>
      (sizes.get(id) ?? 0) < (sizes.get(best) ?? 0) ? id : best,
    );
    place(accountId, target);
  }

  return ordered.flatMap(([accountId, person]) => {
    const teamId = placed.get(accountId);
    return teamId === undefined ? [] : [{ ...person.entry, teamId }];
  });
};
