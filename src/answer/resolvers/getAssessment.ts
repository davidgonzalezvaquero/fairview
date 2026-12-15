import Resolver from '@forge/resolver';
import { err } from '../../shared/result';
import type { GetAssessmentRequest, GetAssessmentResponse, Result } from '../../shared/types';
import { getAssessment } from '../domain/services/getAssessment';
import { answerDependencies } from './dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';

const resolver = new Resolver();

resolver.define<GetAssessmentRequest, Result<GetAssessmentResponse>>(
  'getAssessment',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      if (typeof payload.assignmentId !== 'string') {
        return logRejection('getAssessment', err('VALIDATION_ERROR', 'Invalid request'));
      }
      const result = await getAssessment(
        { actorAccountId: guard.value.accountId, assignmentId: payload.assignmentId },
        answerDependencies,
      );
      return logRejection('getAssessment', result);
    } catch (error) {
      logFailure('getAssessment', error);
      return err('INTERNAL_ERROR', 'Unable to load the assessment');
    }
  },
);

export const handler = resolver.getDefinitions();
