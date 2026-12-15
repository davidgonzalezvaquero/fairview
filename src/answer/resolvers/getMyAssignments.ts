import Resolver from '@forge/resolver';
import { err, ok } from '../../shared/result';
import type { GetMyAssignmentsRequest, GetMyAssignmentsResponse, Result } from '../../shared/types';
import { buildMyAssignments } from '../domain/services/buildMyAssignments';
import { listClosedReviewNotices } from '../domain/services/listClosedReviewNotices';
import { answerDependencies } from './dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';

const resolver = new Resolver();

resolver.define<GetMyAssignmentsRequest, Result<GetMyAssignmentsResponse>>(
  'getMyAssignments',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      const result = await buildMyAssignments(
        {
          actorAccountId: guard.value.accountId,
          reviewId: typeof payload.reviewId === 'string' ? payload.reviewId : undefined,
        },
        answerDependencies,
      );
      if (!result.ok || typeof payload.reviewId === 'string') {
        return logRejection('getMyAssignments', result);
      }
      const closedNotices = await listClosedReviewNotices(
        { actorAccountId: guard.value.accountId },
        answerDependencies,
      );
      return ok({ ...result.value, closedNotices });
    } catch (error) {
      logFailure('getMyAssignments', error);
      return err('INTERNAL_ERROR', 'Unable to load your reviews');
    }
  },
);

export const handler = resolver.getDefinitions();
