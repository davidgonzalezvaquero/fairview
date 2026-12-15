import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { GetPersonAnswersRequest, GetPersonAnswersResponse, Result } from '../../shared/types';
import { getPersonAnswers } from '../domain/services/getPersonAnswers';
import { insightReadDependencies } from './dependencies';
import { guardInsightViewer } from './guardInsightViewer';
import { parsePayload } from './parsePayload';

const NAME = 'getPersonAnswers';
const resolver = new Resolver();

resolver.define<GetPersonAnswersRequest, Result<GetPersonAnswersResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const input = parsePayload(payload, ['reviewId', 'personKey']);
      if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getPersonAnswers(
        { ...input, viewer: guard.value },
        insightReadDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getPersonAnswers failed', error);
      return err('INTERNAL_ERROR', 'Unable to load the answers');
    }
  },
);

export const handler = resolver.getDefinitions();
