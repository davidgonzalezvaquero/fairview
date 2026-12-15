import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import type { PeopleFilter } from '../ports';

/**
 * The team directory as sample data sees it (D-07 point 15): members that are apps or bots
 * (e.g. `config-fy26-bot`) are left out, so they never enter a set nor count in the team sizes
 * of the picker. The real review wizard uses the plain directory. One filter call per read of
 * members, whatever the number of teams.
 */
export const peopleOnlyDirectory = (
  directory: TeamDirectoryGateway,
  filter: PeopleFilter,
): TeamDirectoryGateway => ({
  ...directory,
  async listTeamMembers(teamIds) {
    const members = await directory.listTeamMembers(teamIds);
    if (members.length === 0) return members;
    const people = await filter.keepPeople([...new Set(members.map((member) => member.accountId))]);
    return members.filter((member) => people.has(member.accountId));
  },
});
