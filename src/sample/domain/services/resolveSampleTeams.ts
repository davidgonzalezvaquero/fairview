import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import { SAMPLE_MAX_TEAMS, SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

export interface ResolvedSampleTeam {
  readonly id: string;
  readonly name: string;
  /** Distinct people of this team, each in ONE team only (`participants` has one `team_id` per person and review). */
  readonly accountIds: readonly string[];
}

export const OVERLAPPING_TEAMS_MESSAGE =
  'Each team needs at least 4 different people. Some people belong to more than one of the teams you chose.';

/**
 * The teams of one Add (D-07 point 15): 1 to `SAMPLE_MAX_TEAMS` real teams, repeats ignored, each
 * with at least `SAMPLE_MIN_TEAM_SIZE` DIFFERENT people. A person who belongs to several chosen
 * teams goes to ONE of them, deterministically: first the people of a single team; then the
 * shared ones, by `accountId`, each to the team with fewest people so far (a tie: the team chosen
 * first). Teams are read once and members in one call.
 */
export const resolveSampleTeams = async (
  teamIds: unknown,
  directory: TeamDirectoryGateway,
): Promise<Result<readonly ResolvedSampleTeam[]>> => {
  if (
    !Array.isArray(teamIds) ||
    !teamIds.every((id): id is string => typeof id === 'string' && id.trim().length > 0)
  ) {
    return err('VALIDATION_ERROR', 'Choose a team');
  }
  const chosen = [...new Set(teamIds as readonly string[])];
  if (chosen.length === 0) return err('VALIDATION_ERROR', 'Choose a team');
  if (chosen.length > SAMPLE_MAX_TEAMS) {
    return err('VALIDATION_ERROR', `Choose up to ${SAMPLE_MAX_TEAMS} teams`);
  }

  const known = new Map((await directory.listTeams()).map((team) => [team.id, team]));
  const teams = chosen.map((id) => known.get(id));
  if (teams.some((team) => team === undefined)) {
    return err('VALIDATION_ERROR', 'The team is not available');
  }

  const teamsOf = new Map<string, Set<string>>();
  for (const member of await directory.listTeamMembers(chosen)) {
    if (!known.has(member.teamId) || !chosen.includes(member.teamId)) continue;
    teamsOf.set(member.accountId, (teamsOf.get(member.accountId) ?? new Set()).add(member.teamId));
  }

  const assigned = new Map<string, string[]>(chosen.map((id) => [id, []]));
  const shared: string[] = [];
  for (const [accountId, memberOf] of [...teamsOf].sort(([a], [b]) => a.localeCompare(b))) {
    if (memberOf.size === 1) assigned.get([...memberOf][0] as string)?.push(accountId);
    else shared.push(accountId);
  }
  for (const accountId of shared) {
    const options = chosen.filter((id) => teamsOf.get(accountId)?.has(id));
    const target = options.reduce((best, id) =>
      (assigned.get(id)?.length ?? 0) < (assigned.get(best)?.length ?? 0) ? id : best,
    );
    assigned.get(target)?.push(accountId);
  }

  if (chosen.some((id) => (assigned.get(id)?.length ?? 0) < SAMPLE_MIN_TEAM_SIZE)) {
    return err(
      'VALIDATION_ERROR',
      chosen.length > 1
        ? OVERLAPPING_TEAMS_MESSAGE
        : `Sample data needs a team with at least ${SAMPLE_MIN_TEAM_SIZE} people`,
    );
  }
  return ok(
    chosen.map((id) => ({
      id,
      name: known.get(id)?.name ?? '',
      accountIds: [...(assigned.get(id) ?? [])].sort((a, b) => a.localeCompare(b)),
    })),
  );
};
