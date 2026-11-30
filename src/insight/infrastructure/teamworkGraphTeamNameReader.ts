import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { TeamNameReader } from '../domain/ports';

/** Reads as the current user, so a team that is not visible has no entry. */
export const teamworkGraphTeamNameReader: TeamNameReader = {
  async listTeamNames(actorAccountId): Promise<ReadonlyMap<string, string>> {
    const teams = await teamworkGraphTeamDirectory.listTeamsForUser(actorAccountId);
    return new Map(teams.map((team) => [team.id, team.name]));
  },
};
