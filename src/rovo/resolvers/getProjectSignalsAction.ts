import { getCrossPeriodInsights } from '../../insight/domain/services/getCrossPeriodInsights';
import { countsInGeneralInsights } from '../../insight/domain/services/countsInGeneralInsights';
import { getInsights } from '../../insight/domain/services/getInsights';
import { crossPeriodDependencies } from '../../insight/resolvers/crossPeriodDependencies';
import { insightReadDependencies } from '../../insight/resolvers/dependencies';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { ProjectSignalsActionResponse } from '../domain/entities';
import {
  getProjectSignals,
  type ProjectSignalsDependencies,
} from '../domain/services/getProjectSignals';
import { listVisibleReviews } from './listVisibleReviews';
import { resolveActionViewer, type ActionContext } from './resolveActionViewer';

const NAME = 'getProjectSignalsAction';

const dependencies: ProjectSignalsDependencies = {
  crossPeriod: (input) => getCrossPeriodInsights(input, crossPeriodDependencies),
  insights: (input) => getInsights(input, insightReadDependencies),
  closedReviews: async (viewer) => {
    const visible = await listVisibleReviews(viewer, insightReadDependencies);
    if (!visible.ok) return visible;
    return ok(
      visible.value
        // The same reviews general Insights would count (D-07 point 14).
        .filter(({ review }) => countsInGeneralInsights(review, viewer))
        .sort((left, right) => right.review.periodTo.localeCompare(left.review.periodTo))
        .map(({ review }) => ({ reviewId: review.id, reviewName: review.name })),
    );
  },
};

/**
 * Rovo action `get-project-signals`: projects with lower results or a context signal across
 * the recent closed reviews of the actor's scope. Names and words only (D-22).
 */
export const handler = async (
  _payload: unknown,
  context?: ActionContext,
): Promise<Result<ProjectSignalsActionResponse>> => {
  try {
    await runMigrations();
    const viewer = await resolveActionViewer(context);
    if (!viewer.ok) return logRejection(NAME, viewer);
    const result = await getProjectSignals(viewer.value, dependencies);
    if (!result.ok) return logRejection(NAME, result);
    assertNoPeerAuthorLeak(result.value);
    return result;
  } catch (error) {
    logFailure(NAME, error);
    return err('INTERNAL_ERROR', 'Unable to load project signals');
  }
};
