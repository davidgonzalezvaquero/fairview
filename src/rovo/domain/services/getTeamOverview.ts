import type { InsightViewer } from '../../../insight/domain/entities';
import type { CrossPeriodInput } from '../../../insight/domain/services/loadCrossPeriodContext';
import { logError } from '../../../shared/logError';
import { ok } from '../../../shared/result';
import type {
  CompetencyPairView,
  CrossPeriodThemesView,
  Result,
  ReviewInsightsView,
  TeamTrendRowView,
} from '../../../shared/types';
import type {
  CompetencyLevel,
  GroupTrend,
  TeamChoice,
  TeamCompetencyView,
  TeamOverviewActionResponse,
  TeamThemeView,
} from '../entities';
import type { ProjectSignalsDependencies } from './getProjectSignals';
import { withTimeout } from './withTimeout';

const RANGE = 'LAST_3_REVIEWS';
/** The same step as the `Slightly lower` band of the heatmaps. */
const STEP = 0.2;

export interface TeamOverviewDependencies {
  readonly crossPeriod: ProjectSignalsDependencies['crossPeriod'];
  readonly insights: (input: {
    readonly reviewId: string;
    readonly teamId?: string;
    readonly viewer: InsightViewer;
  }) => Promise<Result<ReviewInsightsView>>;
  readonly themes: (input: CrossPeriodInput) => Promise<Result<CrossPeriodThemesView>>;
  readonly now: () => number;
  /** Time the whole overview may take; themes get whatever is left. */
  readonly budgetMs: number;
}

/** Rounded first, so floating point never moves a difference across the step. */
const stepOf = (difference: number): -1 | 0 | 1 => {
  const rounded = Math.round(difference * 10) / 10;
  if (rounded >= STEP) return 1;
  if (rounded <= -STEP) return -1;
  return 0;
};

const LEVELS: Readonly<Record<-1 | 0 | 1, CompetencyLevel>> = {
  [-1]: 'LOWER',
  0: 'SIMILAR',
  1: 'HIGHER',
};
const TRENDS: Readonly<Record<-1 | 0 | 1, GroupTrend>> = {
  [-1]: 'FALLING',
  0: 'STABLE',
  1: 'RISING',
};

/** The team against everybody the viewer may see in the same review (the whole review for HR). */
const levelsOf = (
  team: readonly CompetencyPairView[],
  scope: readonly CompetencyPairView[],
): readonly TeamCompetencyView[] =>
  team.flatMap(({ key, competency, peersAverage }) => {
    const reference = scope.find((pair) => pair.key === key)?.peersAverage;
    if (peersAverage === null || reference === null || reference === undefined) return [];
    return [{ competency, level: LEVELS[stepOf(peersAverage - reference)] }];
  });

const trendOf = (row: TeamTrendRowView | undefined): GroupTrend | null => {
  const values = (row?.cells ?? []).flatMap((cell) => (cell ? [cell.value] : []));
  const [previous, latest] = values.slice(-2);
  return previous === undefined || latest === undefined ? null : TRENDS[stepOf(latest - previous)];
};

/** Themes are optional: a failure or a slow LLM never costs the rest of the answer. */
const themesOf = async (
  input: CrossPeriodInput,
  deps: TeamOverviewDependencies,
  deadline: number,
): Promise<readonly TeamThemeView[]> => {
  const left = deadline - deps.now();
  if (left <= 0) return [];
  try {
    const result = await withTimeout(() => deps.themes(input), left);
    if (!result.ok || result.value.hidden) return [];
    return result.value.themes.map(({ title, tone, trend }) => ({ title, tone, trend }));
  } catch (error) {
    logError('Team themes not loaded', error);
    return [];
  }
};

/**
 * One team of the viewer's scope as a group (D-22). Without a known team and with several to
 * choose from, the actor chooses. Only competency names, words and theme titles leave here.
 */
export const getTeamOverview = async (
  viewer: InsightViewer,
  teamId: string | undefined,
  deps: TeamOverviewDependencies,
): Promise<Result<TeamOverviewActionResponse>> => {
  const deadline = deps.now() + deps.budgetMs;
  const scope = await deps.crossPeriod({ range: RANGE, viewer });
  if (!scope.ok) return scope;
  const teams: readonly TeamChoice[] = scope.value.filters.teams
    .map(({ id, name }) => ({ teamId: id, teamName: name }))
    .sort((left, right) => left.teamName.localeCompare(right.teamName));
  // An unknown team is never replaced by another one: the actor chooses.
  const target =
    teamId === undefined
      ? teams.length === 1
        ? teams[0]
        : undefined
      : teams.find((team) => team.teamId === teamId);
  if (!target) return ok({ choices: teams });

  const input = { range: RANGE, teamId: target.teamId, viewer } as const;
  const team = await deps.crossPeriod(input);
  if (!team.ok) return team;
  const latest = team.value.reviews.at(-1);
  let competencies: readonly TeamCompetencyView[] = [];
  if (latest) {
    const ofTeam = await deps.insights({
      reviewId: latest.reviewId,
      teamId: target.teamId,
      viewer,
    });
    if (!ofTeam.ok) return ofTeam;
    const ofScope = await deps.insights({ reviewId: latest.reviewId, viewer });
    if (!ofScope.ok) return ofScope;
    competencies = levelsOf(ofTeam.value.competencies ?? [], ofScope.value.competencies ?? []);
  }

  return ok({
    teamName: target.teamName,
    periods: team.value.periodsText,
    competencies,
    trend: trendOf(team.value.teams.find((row) => row.teamId === target.teamId)),
    themes: await themesOf(input, deps, deadline),
  });
};
