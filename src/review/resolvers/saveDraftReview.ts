import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result, SaveDraftReviewRequest, SaveDraftReviewResponse } from '../../shared/types';
import { saveReviewWithPeople } from '../domain/services/saveReviewWithPeople';
import { createSaveReviewDependencies, reviewViews } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<SaveDraftReviewRequest, Result<SaveDraftReviewResponse>>(
  'saveDraftReview',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('saveDraftReview rejected', guard.error.code);
      return guard;
    }
    try {
      const saved = await saveReviewWithPeople(
        { ...payload, actorAccountId: guard.value.accountId },
        createSaveReviewDependencies(guard.value.accountId),
      );
      if (!saved.ok) {
        console.error('saveDraftReview rejected', saved.error.code);
        return saved;
      }

      const review = await sqlReviewRepository.getReview(saved.value.reviewId);
      if (!review) {
        console.error('saveDraftReview rejected', 'NOT_FOUND');
        return err('NOT_FOUND', 'Review not found after saving');
      }
      return ok(await reviewViews.buildDetail(review));
    } catch (error) {
      logError('saveDraftReview failed', error);
      return err('INTERNAL_ERROR', 'Unable to save the review');
    }
  },
);

export const handler = resolver.getDefinitions();
