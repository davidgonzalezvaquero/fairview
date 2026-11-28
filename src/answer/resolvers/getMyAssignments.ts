import Resolver from '@forge/resolver';
import { err } from '../../shared/result';
import type { GetMyAssignmentsRequest, GetMyAssignmentsResponse, Result } from '../../shared/types';
import { buildMyAssignments } from '../domain/services/buildMyAssignments';
import { answerDependencies } from './dependencies';
import { guardReviewer } from './guardReviewer';
import { logFailure, logRejection } from './logFailure';

const resolver = new Resolver();

resolver.define<GetMyAssignmentsRequest, Result<GetMyAssignmentsResponse>>('getMyAssignments', async ({ payload }) => {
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
    return logRejection('getMyAssignments', result);
  } catch (error) {
    logFailure('getMyAssignments', error);
    return err('INTERNAL_ERROR', 'Unable to load your reviews');
  }
});

export const handler = resolver.getDefinitions();
