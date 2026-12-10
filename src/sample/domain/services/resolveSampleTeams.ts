import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import { assignMembersToTeams } from '../../../participant/domain/services/assignMembersToTeams';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import { SAMPLE_MAX_TEAMS, SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

export interface ResolvedSampleTeam {
  readonly id: string;
  readonly name: string;
  /** Distinct people of this team (maybe none), each in ONE team only (`participants` has one `team_id` per person and review). */
  readonly accountIds: readonly string[];
}

/**
 * The teams of one Add (D-07 point 15): 1 to `SAMPLE_MAX_TEAMS` real teams, repeats ignored. People
 * often belong to several teams, so there is no minimum per team: only the DISTINCT people of all
 * the chosen teams together must reach `SAMPLE_MIN_TEAM_SIZE`. A person who belongs to several
 * chosen teams goes to ONE of them with `assignMembersToTeams`, the rule real reviews use. A chosen team can end with no people: it stays in the result, empty (the review keeps it
 * in `teamIds`; no participant carries it). Teams are read once and members in one call.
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

  // The same rule as real reviews (DECISIONS.md, 2026-12-10).
  const placed = assignMembersToTeams(await directory.listTeamMembers(chosen), chosen);
  const assigned = new Map<string, string[]>(chosen.map((id) => [id, []]));
  for (const entry of placed) assigned.get(entry.teamId)?.push(entry.accountId);

  if (placed.length < SAMPLE_MIN_TEAM_SIZE) {
    return err(
      'VALIDATION_ERROR',
      chosen.length > 1
        ? `Sample data needs at least ${SAMPLE_MIN_TEAM_SIZE} different people across the teams you choose`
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
