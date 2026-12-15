import Resolver from '@forge/resolver';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type {
  GetMyResultDetailRequest,
  GetMyResultDetailResponse,
  Result,
} from '../../shared/types';
import { getMyResultDetail } from '../domain/services/getMyResultDetail';
import { myResultsDependencies } from './dependencies';
import { parsePayload } from './parsePayload';

const NAME = 'getMyResultDetail';
const resolver = new Resolver();

resolver.define<GetMyResultDetailRequest, Result<GetMyResultDetailResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const input = parsePayload(payload, ['reviewId']);
      if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getMyResultDetail(
        { reviewId: input.reviewId, actorAccountId: guard.value.accountId },
        myResultsDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getMyResultDetail failed', error);
      return err('INTERNAL_ERROR', 'Unable to load your results');
    }
  },
);

export const handler = resolver.getDefinitions();
