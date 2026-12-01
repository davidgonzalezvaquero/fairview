import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { TeamNameReader } from '../domain/ports';

/** Reads as the current user, so a team that is not visible has no entry. */
export const teamworkGraphTeamNameReader: TeamNameReader = {
  async listTeamNames(): Promise<ReadonlyMap<string, string>> {
    const teams = await teamworkGraphTeamDirectory.listTeams();
    return new Map(teams.map((team) => [team.id, team.name]));
  },
};
