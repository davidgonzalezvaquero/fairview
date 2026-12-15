import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import { createViewerCache, listTeamsFor } from '../../participant/infrastructure/viewerTeamCache';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { EmptyRequest, ListTeamsResponse, Result } from '../../shared/types';

const resolver = new Resolver();

/** Reads every member of every team: the heaviest Teamwork Graph read, kept per user. */
const teamsWithCounts = createViewerCache<ListTeamsResponse>();

const loadTeamsWithCounts = async (viewerAccountId: string): Promise<ListTeamsResponse> => {
  const teams = await listTeamsFor(viewerAccountId);
  const members = await teamworkGraphTeamDirectory.listTeamMembers(teams.map((team) => team.id));
  const counts = new Map<string, number>();
  for (const member of members) counts.set(member.teamId, (counts.get(member.teamId) ?? 0) + 1);
  return teams.map((team) => ({ ...team, memberCount: counts.get(team.id) ?? 0 }));
};

resolver.define<EmptyRequest, Result<ListTeamsResponse>>('listTeams', async () => {
  const guard = await guardHrAdmin();
  if (!guard.ok) {
    console.error('listTeams rejected', guard.error.code);
    return guard;
  }
  const viewer = guard.value.accountId;
  try {
    return ok(await teamsWithCounts(viewer, () => loadTeamsWithCounts(viewer)));
  } catch (error) {
    logError('listTeams failed', error);
    return err('INTERNAL_ERROR', 'Unable to list teams');
  }
});

export const handler = resolver.getDefinitions();
