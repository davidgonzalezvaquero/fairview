import { logFailure, logRejection } from '../../answer/resolvers/logFailure';
import { getInsights } from '../../insight/domain/services/getInsights';
import { getReviewThemes } from '../../insight/domain/services/getReviewThemes';
import {
  insightReadDependencies,
  reviewThemeDependencies,
} from '../../insight/resolvers/dependencies';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { ReviewThemesActionResponse } from '../domain/entities';
import { listVisibleReviews } from './listVisibleReviews';
import { readActionInput } from './readActionInput';
import { resolveActionViewer, type ActionContext } from './resolveActionViewer';

const NAME = 'getReviewThemesAction';

/**
 * Rovo action `get-review-themes`: themes and project signals of one review over the actor's
 * scope. Signals carry only project name and kind: no averages, ratings, counts or names.
 */
export const handler = async (
  payload: unknown,
  context?: ActionContext,
): Promise<Result<ReviewThemesActionResponse>> => {
  try {
    await runMigrations();
    const viewer = await resolveActionViewer(context);
    if (!viewer.ok) return logRejection(NAME, viewer);
    const visible = await listVisibleReviews(viewer.value, insightReadDependencies);
    if (!visible.ok) return logRejection(NAME, visible);

    // Without an id only a single visible review is taken; an unknown id lists them all.
    const reviewId = readActionInput(payload, 'reviewId');
    const matches = visible.value.filter(
      ({ review }) => reviewId === undefined || review.id === reviewId,
    );
    const [target] = matches;
    if (!target || matches.length > 1) {
      const choices = visible.value.map(({ review }) => ({
        reviewId: review.id,
        reviewName: review.name,
      }));
      assertNoPeerAuthorLeak(choices);
      return ok({ choices });
    }

    const input = { reviewId: target.review.id, viewer: viewer.value };
    const [themes, insights] = await Promise.all([
      getReviewThemes(input, reviewThemeDependencies),
      getInsights(input, insightReadDependencies),
    ]);
    if (!themes.ok) return logRejection(NAME, themes);
    if (!insights.ok) return logRejection(NAME, insights);
    const response = {
      themes: themes.value.themes,
      // Copied field by field: nothing else of the heatmap leaves the backend.
      projectSignals: (insights.value.projects?.rows ?? []).flatMap(({ projectName, signal }) =>
        signal ? [{ projectName, kind: signal.kind }] : [],
      ),
    };
    assertNoPeerAuthorLeak(response);
    return ok(response);
  } catch (error) {
    logFailure(NAME, error);
    return err('INTERNAL_ERROR', 'Unable to load themes');
  }
};
