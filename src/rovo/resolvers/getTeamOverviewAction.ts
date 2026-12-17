import { getCrossPeriodInsights } from '../../insight/domain/services/getCrossPeriodInsights';
import { getCrossPeriodThemes } from '../../insight/domain/services/getCrossPeriodThemes';
import { getInsights } from '../../insight/domain/services/getInsights';
import {
  crossPeriodDependencies,
  crossPeriodThemeDependencies,
} from '../../insight/resolvers/crossPeriodDependencies';
import { insightReadDependencies } from '../../insight/resolvers/dependencies';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { err } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { TeamOverviewActionResponse } from '../domain/entities';
import { getTeamOverview, type TeamOverviewDependencies } from '../domain/services/getTeamOverview';
import { readActionInput } from './readActionInput';
import { resolveActionViewer, type ActionContext } from './resolveActionViewer';

const NAME = 'getTeamOverviewAction';

const dependencies: TeamOverviewDependencies = {
  crossPeriod: (input) => getCrossPeriodInsights(input, crossPeriodDependencies),
  insights: (input) => getInsights(input, insightReadDependencies),
  themes: (input) => getCrossPeriodThemes(input, crossPeriodThemeDependencies),
  now: () => Date.now(),
  // An action has 55 s; the margin covers the migrations, the permission check and the reply.
  budgetMs: 45_000,
};

/**
 * Rovo action `get-team-overview`: one team of the actor's scope as a group, across recent
 * closed reviews. An unknown or missing team leads to the list of teams (D-22).
 */
export const handler = async (
  payload: unknown,
  context?: ActionContext,
): Promise<Result<TeamOverviewActionResponse>> => {
  try {
    await runMigrations();
    const viewer = await resolveActionViewer(context);
    if (!viewer.ok) return logRejection(NAME, viewer);
    const result = await getTeamOverview(
      viewer.value,
      readActionInput(payload, 'teamId'),
      dependencies,
    );
    if (!result.ok) return logRejection(NAME, result);
    assertNoPeerAuthorLeak(result.value);
    return result;
  } catch (error) {
    logFailure(NAME, error);
    return err('INTERNAL_ERROR', 'Unable to load the team overview');
  }
};
