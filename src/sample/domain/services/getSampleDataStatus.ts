import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import { ok } from '../../../shared/result';
import type { Result, SampleDataStatusResponse } from '../../../shared/types';
import type { SampleDataRepository } from '../ports';
import { SAMPLE_MAX_PEOPLE, SAMPLE_MAX_TEAMS, SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

/** Every real team with 4 or more people (not only the loader's) and the samples stored. */
export const getSampleDataStatus = async (dependencies: {
  readonly directory: TeamDirectoryGateway;
  readonly samples: SampleDataRepository;
}): Promise<Result<SampleDataStatusResponse>> => {
  const teams = await dependencies.directory.listTeams();
  const members =
    teams.length === 0
      ? []
      : await dependencies.directory.listTeamMembers(teams.map((team) => team.id));
  const peopleByTeam = new Map<string, Set<string>>();
  for (const member of members) {
    const people = peopleByTeam.get(member.teamId) ?? new Set<string>();
    people.add(member.accountId);
    peopleByTeam.set(member.teamId, people);
  }
  const options = teams
    .map((team) => ({
      id: team.id,
      name: team.name,
      memberCount: peopleByTeam.get(team.id)?.size ?? 0,
      ...(team.avatarUrl ? { avatarUrl: team.avatarUrl } : {}),
      ...(team.description ? { description: team.description } : {}),
    }))
    .filter((team) => team.memberCount >= SAMPLE_MIN_TEAM_SIZE)
    .sort((left, right) => left.name.localeCompare(right.name));
  return ok({
    teams: options,
    minTeamSize: SAMPLE_MIN_TEAM_SIZE,
    maxTeams: SAMPLE_MAX_TEAMS,
    maxPeople: SAMPLE_MAX_PEOPLE,
    sampleReviewCount: await dependencies.samples.countSampleReviews(),
  });
};
