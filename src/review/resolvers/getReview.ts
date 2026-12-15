import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { GetReviewRequest, GetReviewResponse, Result } from '../../shared/types';
import { reviewViews } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<GetReviewRequest, Result<GetReviewResponse>>('getReview', async ({ payload }) => {
  const guard = await guardHrAdmin();
  if (!guard.ok) {
    console.error('getReview rejected', guard.error.code);
    return guard;
  }
  try {
    const review = await sqlReviewRepository.getReview(payload.id);
    if (!review) return ok(null);
    return ok(await reviewViews.buildDetail(review));
  } catch (error) {
    logError('getReview failed', error);
    return err('INTERNAL_ERROR', 'Unable to load the review');
  }
});

export const handler = resolver.getDefinitions();
