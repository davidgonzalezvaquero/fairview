import type { TeamMemberEntry } from '../ports';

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
  const person = new Map<string, TeamMemberEntry>();
  const teamsOf = new Map<string, Set<string>>();
  for (const entry of members) {
    if (!selected.includes(entry.teamId)) continue;
    if (!person.has(entry.accountId)) person.set(entry.accountId, entry);
    teamsOf.set(entry.accountId, (teamsOf.get(entry.accountId) ?? new Set()).add(entry.teamId));
  }

  const sizes = new Map<string, number>(selected.map((id) => [id, 0]));
  const chosen = new Map<string, string>();
  const place = (accountId: string, teamId: string): void => {
    chosen.set(accountId, teamId);
    sizes.set(teamId, (sizes.get(teamId) ?? 0) + 1);
  };

  const ordered = [...teamsOf].sort(([a], [b]) => a.localeCompare(b));
  const shared: Array<readonly [string, Set<string>]> = [];
  for (const [accountId, memberOf] of ordered) {
    if (memberOf.size === 1) place(accountId, [...memberOf][0] as string);
    else shared.push([accountId, memberOf]);
  }
  for (const [accountId, memberOf] of shared) {
    const options = selected.filter((id) => memberOf.has(id));
    const target = options.reduce((best, id) =>
      (sizes.get(id) ?? 0) < (sizes.get(best) ?? 0) ? id : best,
    );
    place(accountId, target);
  }

  return ordered.map(([accountId]) => ({
    ...(person.get(accountId) as TeamMemberEntry),
    teamId: chosen.get(accountId) as string,
  }));
};
