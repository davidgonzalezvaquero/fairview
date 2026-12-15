import { listTeamsFor } from '../../participant/infrastructure/viewerTeamCache';
import type { TeamNameReader } from '../domain/ports';

/**
 * Reads as the current user, so a team that is not visible has no entry. Cached per user
 * for a few minutes: Insights, themes and the answers page ask for it at the same time.
 */
export const teamworkGraphTeamNameReader: TeamNameReader = {
  async listTeamNames(actorAccountId: string): Promise<ReadonlyMap<string, string>> {
    const teams = await listTeamsFor(actorAccountId);
    return new Map(teams.map((team) => [team.id, team.name]));
  },
};
