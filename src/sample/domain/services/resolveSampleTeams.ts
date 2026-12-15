import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import { assignMembersToTeams } from '../../../participant/domain/services/assignMembersToTeams';
import { balanceSampleTeams } from './balanceSampleTeams';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import { SAMPLE_MAX_TEAMS, SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

export interface ResolvedSampleTeam {
  readonly id: string;
  readonly name: string;
  /** Distinct people of this team (at least 3 when several teams are kept), each in ONE team only (`participants` has one `team_id` per person and review). */
  readonly accountIds: readonly string[];
}

export interface ResolvedSampleTeams {
  /** The kept teams, in the order of choice. */
  readonly teams: readonly ResolvedSampleTeam[];
  /** Names of the chosen teams left out because they could not reach 3 people. */
  readonly leftOutNames: readonly string[];
}

/**
 * The teams of one Add (D-07 point 15): 1 to `SAMPLE_MAX_TEAMS` real teams, repeats ignored. People
 * often belong to several teams, so there is no minimum per team: only the DISTINCT people of all
 * the chosen teams together must reach `SAMPLE_MIN_TEAM_SIZE`. A person who belongs to several
 * chosen teams goes to ONE of them with `assignMembersToTeams`, the rule real reviews use, and
 * then `balanceSampleTeams` moves shared people so that every kept team has at least 3: a chosen
 * team that cannot reach 3 is left out of the result (unless that would leave fewer than
 * `SAMPLE_MIN_TEAM_SIZE` people). Teams are read once and members in one call.
 */
export const resolveSampleTeams = async (
  teamIds: unknown,
  directory: TeamDirectoryGateway,
): Promise<Result<ResolvedSampleTeams>> => {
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

  // The rule of real reviews (see DECISIONS.md), then rebalanced so that no kept team is
  // hidden in Insights. If rebalancing leaves too few people, the plain rule is kept.
  const members = await directory.listTeamMembers(chosen);
  const placed = assignMembersToTeams(members, chosen);
  const balanced = balanceSampleTeams(placed, members, chosen);
  const balancedCount = [...balanced.values()].reduce((sum, people) => sum + people.length, 0);
  const assigned: ReadonlyMap<string, readonly string[]> =
    balancedCount >= SAMPLE_MIN_TEAM_SIZE
      ? balanced
      : new Map(
          chosen.map((id) => [
            id,
            placed.filter((entry) => entry.teamId === id).map((entry) => entry.accountId),
          ]),
        );

  if (placed.length < SAMPLE_MIN_TEAM_SIZE) {
    return err(
      'VALIDATION_ERROR',
      chosen.length > 1
        ? `Sample data needs at least ${SAMPLE_MIN_TEAM_SIZE} different people across the teams you choose`
        : `Sample data needs a team with at least ${SAMPLE_MIN_TEAM_SIZE} people`,
    );
  }
  return ok({
    teams: chosen
      .filter((id) => assigned.has(id))
      .map((id) => ({
        id,
        name: known.get(id)?.name ?? '',
        accountIds: [...(assigned.get(id) ?? [])].sort((a, b) => a.localeCompare(b)),
      })),
    leftOutNames: chosen
      .filter((id) => !assigned.has(id))
      .map((id) => known.get(id)?.name ?? ''),
  });
};
