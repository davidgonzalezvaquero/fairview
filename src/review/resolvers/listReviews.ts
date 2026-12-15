import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { ListReviewsRequest, ListReviewsResponse, Result } from '../../shared/types';
import { listReviews as listReviewsUseCase } from '../domain/services/listReviews';
import { reviewViews } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<ListReviewsRequest, Result<ListReviewsResponse>>(
  'listReviews',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('listReviews rejected', guard.error.code);
      return guard;
    }
    try {
      const reviews = await listReviewsUseCase(payload, {
        repository: sqlReviewRepository,
        views: reviewViews,
      });
      return ok(reviews);
    } catch (error) {
      logError('listReviews failed', error);
      return err('INTERNAL_ERROR', 'Unable to list reviews');
    }
  },
);

export const handler = resolver.getDefinitions();
