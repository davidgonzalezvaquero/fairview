import Resolver from '@forge/resolver';
import { err } from '../../shared/result';
import type { SaveAnswerRequest, SaveAnswerResponse, Result } from '../../shared/types';
import { saveAnswer } from '../domain/services/saveAnswer';
import { answerDependencies } from './dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';

const resolver = new Resolver();

resolver.define<SaveAnswerRequest, Result<SaveAnswerResponse>>(
  'saveAnswer',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      if (typeof payload.assignmentId !== 'string' || typeof payload.questionId !== 'string') {
        return logRejection('saveAnswer', err('VALIDATION_ERROR', 'Invalid request'));
      }
      const result = await saveAnswer(
        {
          actorAccountId: guard.value.accountId,
          assignmentId: payload.assignmentId,
          questionId: payload.questionId,
          rating: payload.rating,
          comment: payload.comment,
          evidence: payload.evidence,
        },
        answerDependencies,
      );
      return logRejection('saveAnswer', result);
    } catch (error) {
      logFailure('saveAnswer', error);
      return err('INTERNAL_ERROR', 'Unable to save the answer');
    }
  },
);

export const handler = resolver.getDefinitions();
