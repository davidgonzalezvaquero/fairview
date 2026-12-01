import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { EmptyRequest, ListTeamsResponse, Result } from '../../shared/types';

const resolver = new Resolver();

resolver.define<EmptyRequest, Result<ListTeamsResponse>>('listTeams', async () => {
  const guard = await guardHrAdmin();
  if (!guard.ok) return guard;
  try {
    const teams = await teamworkGraphTeamDirectory.listTeams();
    const members = await teamworkGraphTeamDirectory.listTeamMembers(teams.map((team) => team.id));
    const counts = new Map<string, number>();
    for (const member of members) counts.set(member.teamId, (counts.get(member.teamId) ?? 0) + 1);
    return ok(
      teams.map((team) => ({
        id: team.id,
        name: team.name,
        memberCount: counts.get(team.id) ?? 0,
      })),
    );
  } catch (error) {
    logError('listTeams failed', error);
    return err('INTERNAL_ERROR', 'Unable to list teams');
  }
});

export const handler = resolver.getDefinitions();
