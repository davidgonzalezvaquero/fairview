import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { err, ok } from '../../shared/result';
import type { Result, SaveDraftReviewRequest, SaveDraftReviewResponse } from '../../shared/types';
import { saveReviewWithPeople } from '../domain/services/saveReviewWithPeople';
import { reviewViews, saveReviewDependencies } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<SaveDraftReviewRequest, Result<SaveDraftReviewResponse>>(
  'saveDraftReview',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) return guard;
    try {
      const saved = await saveReviewWithPeople(
        { ...payload, actorAccountId: guard.value.accountId },
        saveReviewDependencies,
      );
      if (!saved.ok) return saved;

      const review = await sqlReviewRepository.getReview(saved.value.reviewId);
      if (!review) return err('NOT_FOUND', 'Review not found after saving');
      return ok(await reviewViews.buildDetail(review));
    } catch (error) {
      console.error('saveDraftReview failed', error);
      return err('INTERNAL_ERROR', 'Unable to save the review');
    }
  },
);

export const handler = resolver.getDefinitions();
