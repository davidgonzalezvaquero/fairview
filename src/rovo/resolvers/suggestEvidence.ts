import Resolver from '@forge/resolver';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { err } from '../../shared/result';
import type { Result, SuggestEvidenceRequest, SuggestEvidenceResponse } from '../../shared/types';
import { suggestEvidence } from '../domain/services/suggestEvidence';
import { suggestEvidenceDependencies } from './dependencies';

const resolver = new Resolver();

resolver.define<SuggestEvidenceRequest, Result<SuggestEvidenceResponse>>(
  'suggestEvidence',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      const { reviewId, assignmentId, questionId } = payload;
      if (
        typeof reviewId !== 'string' ||
        typeof assignmentId !== 'string' ||
        typeof questionId !== 'string'
      ) {
        return logRejection('suggestEvidence', err('VALIDATION_ERROR', 'Invalid request'));
      }
      const result = await suggestEvidence(
        { actorAccountId: guard.value.accountId, reviewId, assignmentId, questionId },
        suggestEvidenceDependencies,
      );
      return logRejection('suggestEvidence', result);
    } catch (error) {
      logFailure('suggestEvidence', error);
      return err('INTERNAL_ERROR', 'Unable to load evidence');
    }
  },
);

export const handler = resolver.getDefinitions();
