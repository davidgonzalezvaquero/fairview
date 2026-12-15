import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result, SetManagerRequest, SetManagerResponse } from '../../shared/types';
import { setParticipantManager } from '../domain/services/setParticipantManager';
import { createSetManagerDependencies, reviewViews } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

const parsePayload = (payload: unknown): SetManagerRequest | undefined => {
  if (typeof payload !== 'object' || payload === null) return undefined;
  const { reviewId, personKey, managerAccountId } = payload as Record<string, unknown>;
  const managerValid =
    managerAccountId === null ||
    (typeof managerAccountId === 'string' && managerAccountId.length > 0);
  return typeof reviewId === 'string' && typeof personKey === 'string' && managerValid
    ? { reviewId, personKey, managerAccountId }
    : undefined;
};

resolver.define<SetManagerRequest, Result<SetManagerResponse>>(
  'setManager',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('setManager rejected', guard.error.code);
      return guard;
    }
    const input = parsePayload(payload);
    if (!input) {
      console.error('setManager rejected', 'VALIDATION_ERROR');
      return err('VALIDATION_ERROR', 'Invalid request');
    }
    try {
      const outcome = await setParticipantManager(input, createSetManagerDependencies());
      if (!outcome.ok) {
        console.error('setManager rejected', outcome.error.code);
        return outcome;
      }
      const review = await sqlReviewRepository.getReview(input.reviewId);
      if (!review) {
        console.error('setManager rejected', 'NOT_FOUND');
        return err('NOT_FOUND', 'Review not found');
      }
      return ok({
        review: await reviewViews.buildDetail(review),
        recalculated: outcome.value.recalculated,
      });
    } catch (error) {
      logError('setManager failed', error);
      return err('INTERNAL_ERROR', 'Unable to set the manager');
    }
  },
);

export const handler = resolver.getDefinitions();
