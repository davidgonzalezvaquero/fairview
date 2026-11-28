import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { RemovePeerRequest, RemovePeerResponse, Result } from '../../shared/types';
import { reviewPeopleRepository, reviewViews } from '../infrastructure/dependencies';
import { sqlReviewRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<RemovePeerRequest, Result<RemovePeerResponse>>('removePeer', async ({ payload }) => {
  const guard = await guardHrAdmin();
  if (!guard.ok) return guard;
  try {
    const reviewId = await reviewPeopleRepository.getPeerReviewId(payload.assignmentId);
    if (!reviewId) return err('NOT_FOUND', 'Peer assignment not found');
    const review = await sqlReviewRepository.getReview(reviewId);
    if (!review || review.status !== 'DRAFT') {
      return err('VALIDATION_ERROR', 'Peers can only be removed from a Draft review');
    }
    await reviewPeopleRepository.removePeer(payload.assignmentId);
    return ok(await reviewViews.buildDetail(review));
  } catch (error) {
    logError('removePeer failed', error);
    return err('INTERNAL_ERROR', 'Unable to remove the peer');
  }
});

export const handler = resolver.getDefinitions();
