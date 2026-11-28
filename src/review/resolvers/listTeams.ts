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
    const teams = await teamworkGraphTeamDirectory.listTeamsForUser(guard.value.accountId);
    const teamsWithCounts = await Promise.all(
      teams.map(async (team) => {
        const members = await teamworkGraphTeamDirectory.listTeamMembers([team.id]);
        return { id: team.id, name: team.name, memberCount: members.length };
      }),
    );
    return ok(teamsWithCounts);
  } catch (error) {
    logError('listTeams failed', error);
    return err('INTERNAL_ERROR', 'Unable to list teams');
  }
});

export const handler = resolver.getDefinitions();
