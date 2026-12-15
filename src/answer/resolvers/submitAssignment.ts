import Resolver from '@forge/resolver';
import { err } from '../../shared/result';
import type { SubmitAssignmentRequest, SubmitAssignmentResponse, Result } from '../../shared/types';
import { submitAssignment } from '../domain/services/submitAssignment';
import { answerDependencies } from './dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';

const resolver = new Resolver();

resolver.define<SubmitAssignmentRequest, Result<SubmitAssignmentResponse>>(
  'submitAssignment',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      if (typeof payload.assignmentId !== 'string') {
        return logRejection('submitAssignment', err('VALIDATION_ERROR', 'Invalid request'));
      }
      const result = await submitAssignment(
        { actorAccountId: guard.value.accountId, assignmentId: payload.assignmentId },
        answerDependencies,
      );
      return logRejection('submitAssignment', result);
    } catch (error) {
      logFailure('submitAssignment', error);
      return err('INTERNAL_ERROR', 'Unable to submit the assessment');
    }
  },
);

export const handler = resolver.getDefinitions();
