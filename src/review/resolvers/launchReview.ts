import Resolver from '@forge/resolver';
import { sqlAssignmentRepository } from '../../assignment/infrastructure/sqlAssignmentRepository';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { LaunchReviewRequest, LaunchReviewResponse, Result } from '../../shared/types';
import { launchReview } from '../domain/services/launchReview';
import { reviewViews } from '../infrastructure/dependencies';
import { sqlReviewLaunchRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();
const clock = { now: (): string => new Date().toISOString() };

resolver.define<LaunchReviewRequest, Result<LaunchReviewResponse>>(
  'launchReview',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('launchReview rejected', guard.error.code);
      return guard;
    }
    try {
      if (typeof payload.reviewId !== 'string') {
        console.error('launchReview rejected', 'VALIDATION_ERROR');
        return err('VALIDATION_ERROR', 'Invalid request');
      }
      const launched = await launchReview(
        { reviewId: payload.reviewId },
        {
          reviews: sqlReviewLaunchRepository,
          participants: sqlParticipantRepository,
          assignments: sqlAssignmentRepository,
          clock,
        },
      );
      if (!launched.ok) {
        console.error('launchReview rejected', launched.error.code, launched.error.message);
        return launched;
      }
      return ok(await reviewViews.buildDetail(launched.value));
    } catch (error) {
      logError('launchReview failed', error);
      return err('INTERNAL_ERROR', 'Unable to launch the review. Reload to check its status.');
    }
  },
);

export const handler = resolver.getDefinitions();
