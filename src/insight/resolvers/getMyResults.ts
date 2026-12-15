import Resolver from '@forge/resolver';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { GetMyResultsRequest, GetMyResultsResponse, Result } from '../../shared/types';
import { getMyResults } from '../domain/services/getMyResults';
import { myResultsDependencies } from './dependencies';

const NAME = 'getMyResults';
const resolver = new Resolver();

resolver.define<GetMyResultsRequest, Result<GetMyResultsResponse>>(NAME, async () => {
  const guard = await guardReviewer();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const result = await getMyResults(
      { actorAccountId: guard.value.accountId },
      myResultsDependencies,
    );
    if (result.ok) assertNoPeerAuthorLeak(result.value);
    return logRejection(NAME, result);
  } catch (error) {
    logError('getMyResults failed', error);
    return err('INTERNAL_ERROR', 'Unable to load your results');
  }
});

export const handler = resolver.getDefinitions();
