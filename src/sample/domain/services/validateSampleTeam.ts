import type { TeamDirectoryGateway, TeamMemberEntry } from '../../../participant/domain/ports';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import { SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

export interface ValidSampleTeam {
  readonly id: string;
  readonly name: string;
  /** One entry per person. */
  readonly members: readonly TeamMemberEntry[];
}

/** The team exists and has at least `SAMPLE_MIN_TEAM_SIZE` people. */
export const validateSampleTeam = async (
  teamId: unknown,
  directory: TeamDirectoryGateway,
): Promise<Result<ValidSampleTeam>> => {
  if (typeof teamId !== 'string' || teamId.trim().length === 0) {
    return err('VALIDATION_ERROR', 'Choose a team');
  }
  const team = (await directory.listTeams()).find((entry) => entry.id === teamId);
  if (!team) return err('VALIDATION_ERROR', 'The team is not available');
  const members = [
    ...new Map(
      (await directory.listTeamMembers([team.id])).map((member) => [member.accountId, member]),
    ).values(),
  ];
  if (members.length < SAMPLE_MIN_TEAM_SIZE) {
    return err('VALIDATION_ERROR', `Sample data needs a team with at least ${SAMPLE_MIN_TEAM_SIZE} people`);
  }
  return ok({ id: team.id, name: team.name, members });
};
