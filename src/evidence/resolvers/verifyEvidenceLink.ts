import Resolver from '@forge/resolver';
import { answerDependencies } from '../../answer/resolvers/dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { err } from '../../shared/result';
import type {
  Result,
  VerifyEvidenceLinkRequest,
  VerifyEvidenceLinkResponse,
} from '../../shared/types';
import { verifyEvidenceLink } from '../domain/services/verifyEvidenceLink';

const resolver = new Resolver();

resolver.define<VerifyEvidenceLinkRequest, Result<VerifyEvidenceLinkResponse>>(
  'verifyEvidenceLink',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      if (typeof payload.assignmentId !== 'string' || typeof payload.url !== 'string') {
        return logRejection('verifyEvidenceLink', err('VALIDATION_ERROR', 'Invalid request'));
      }
      const result = await verifyEvidenceLink(
        {
          actorAccountId: guard.value.accountId,
          assignmentId: payload.assignmentId,
          url: payload.url,
        },
        answerDependencies,
      );
      return logRejection('verifyEvidenceLink', result);
    } catch (error) {
      logFailure('verifyEvidenceLink', error);
      return err('INTERNAL_ERROR', 'Unable to check this link');
    }
  },
);

export const handler = resolver.getDefinitions();
