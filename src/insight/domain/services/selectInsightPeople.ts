import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { FilterOptionView, Result } from '../../../shared/types';
import type { InsightsFilter, ProjectMembership, ReviewInsightData } from '../entities';
import type { InsightContext, InsightReadDependencies } from './loadInsightContext';

export interface InsightSelection {
  /** accountIds in scope that pass the filters. Backend only. */
  readonly personIds: readonly string[];
  readonly teamNames: ReadonlyMap<string, string>;
  /** Undefined when project data is not available. */
  readonly projects?: readonly ProjectMembership[];
  readonly filters: {
    readonly teams: readonly FilterOptionView[];
    readonly projects?: readonly FilterOptionView[];
    readonly selected: InsightsFilter;
  };
}

const byName = (left: FilterOptionView, right: FilterOptionView): number =>
  left.name.localeCompare(right.name) || left.id.localeCompare(right.id);

/** Filter options and selection, both limited to the viewer's scope. */
export const selectInsightPeople = async (
  input: InsightsFilter & { readonly actorAccountId: string },
  context: InsightContext,
  dependencies: Pick<InsightReadDependencies, 'teams' | 'projects'>,
): Promise<Result<InsightSelection>> => {
  const { review, participants } = context;
  const inScope = new Set(participants.map((p) => p.accountId));
  const teamNames = await dependencies.teams.listTeamNames(input.actorAccountId);
  const teams = [...new Set(participants.map((p) => p.teamId))]
    .flatMap((id) => {
      const name = teamNames.get(id);
      return name === undefined ? [] : [{ id, name }];
    })
    .sort(byName);
  let found: readonly ProjectMembership[] | undefined;
  try {
    found = await dependencies.projects?.listProjects({
      periodFrom: review.periodFrom,
      periodTo: review.periodTo,
      participantIds: [...inScope],
    });
  } catch (error) {
    // Insights stay usable without heatmap and project filter.
    logError('Project membership read failed', error);
    // Never show unfiltered data to someone who asked for one project.
    if (input.projectKey !== undefined) return err('INTERNAL_ERROR', 'Unable to load projects');
  }
  const projects = found
    ?.map((project) => ({
      ...project,
      memberAccountIds: project.memberAccountIds.filter((id) => inScope.has(id)),
    }))
    .filter((project) => project.memberAccountIds.length > 0);

  const { teamId, projectKey } = input;
  if (teamId !== undefined && !teams.some((team) => team.id === teamId)) {
    return err('VALIDATION_ERROR', 'Unknown team');
  }
  const project = projects?.find((item) => item.projectKey === projectKey);
  if (projectKey !== undefined && !project) return err('VALIDATION_ERROR', 'Unknown project');

  return ok({
    personIds: participants
      .filter((p) => teamId === undefined || p.teamId === teamId)
      .filter((p) => !project || project.memberAccountIds.includes(p.accountId))
      .map((p) => p.accountId),
    teamNames,
    projects,
    filters: {
      teams,
      projects: projects
        ?.map((item) => ({ id: item.projectKey, name: item.projectName }))
        .sort(byName),
      selected: { teamId, projectKey },
    },
  });
};

/** Only the selected people, the assignments about them and their answers. */
export const restrictInsightData = (
  data: ReviewInsightData,
  personIds: readonly string[],
): ReviewInsightData => {
  const selected = new Set(personIds);
  const assignments = data.assignments.filter((a) => selected.has(a.revieweeId));
  const assignmentIds = new Set(assignments.map((a) => a.id));
  return {
    participants: data.participants.filter((p) => selected.has(p.accountId)),
    assignments,
    answers: data.answers.filter((answer) => assignmentIds.has(answer.assignmentId)),
  };
};
