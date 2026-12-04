import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { DeleteReviewRequest, DeleteReviewResponse, Result } from '../../shared/types';
import { deleteReview } from '../domain/services/deleteReview';
import { sqlReviewDeleteRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<DeleteReviewRequest, Result<DeleteReviewResponse>>(
  'deleteReview',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('deleteReview rejected', guard.error.code);
      return guard;
    }
    try {
      if (typeof payload?.reviewId !== 'string') {
        console.error('deleteReview rejected', 'VALIDATION_ERROR');
        return err('VALIDATION_ERROR', 'Invalid request');
      }
      const deleted = await deleteReview(
        { reviewId: payload.reviewId },
        { reviews: sqlReviewDeleteRepository },
      );
      if (!deleted.ok) {
        console.error('deleteReview rejected', deleted.error.code, deleted.error.message);
      }
      return deleted;
    } catch (error) {
      logError('deleteReview failed', error);
      return err('INTERNAL_ERROR', 'Unable to delete the review. Reload to check its status.');
    }
  },
);

export const handler = resolver.getDefinitions();
