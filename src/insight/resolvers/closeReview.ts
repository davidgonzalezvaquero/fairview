import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { reviewViews } from '../../review/infrastructure/dependencies';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { CloseReviewRequest, CloseReviewResponse, Result } from '../../shared/types';
import { closeReview } from '../domain/services/closeReview';
import { enqueueReviewSummaries } from '../domain/services/enqueueReviewSummaries';
import { closeDependencies, enqueueDependencies } from './dependencies';
import { parsePayload } from './parsePayload';

const NAME = 'closeReview';
const resolver = new Resolver();

resolver.define<CloseReviewRequest, Result<CloseReviewResponse>>(NAME, async ({ payload }) => {
  const guard = await guardHrAdmin();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const input = parsePayload(payload, ['reviewId']);
    if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
    const closed = await closeReview({ reviewId: input.reviewId }, closeDependencies);
    if (!closed.ok) return logRejection(NAME, closed);
    try {
      await enqueueReviewSummaries(closed.value.id, enqueueDependencies);
    } catch (error) {
      // The review stays closed: the hourly sweep queues the summaries again.
      logError('closeReview summary queueing failed', error);
    }
    const view = await reviewViews.buildDetail(closed.value);
    // `createdBy` is part of the review view (the HR admin who created the review, not the
    // author of an assessment), so only that field is left out of the D-03 audit.
    assertNoPeerAuthorLeak({
      questions: view.questions,
      people: view.people,
      completion: view.completion,
    });
    return ok(view);
  } catch (error) {
    logError('closeReview failed', error);
    return err('INTERNAL_ERROR', 'Unable to close the review');
  }
});

export const handler = resolver.getDefinitions();
