import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { GetReviewThemesRequest, GetReviewThemesResponse, Result } from '../../shared/types';
import { getReviewThemes } from '../domain/services/getReviewThemes';
import { detect, insightReadDependencies } from './dependencies';
import { guardInsightViewer } from './guardInsightViewer';
import { parsePayload } from './parsePayload';

const NAME = 'getReviewThemes';
const resolver = new Resolver();

resolver.define<GetReviewThemesRequest, Result<GetReviewThemesResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const input = parsePayload(payload, ['reviewId'], ['teamId', 'projectKey']);
      if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getReviewThemes(
        { ...input, viewer: guard.value },
        { ...insightReadDependencies, detect },
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getReviewThemes failed', error);
      return err('INTERNAL_ERROR', 'Unable to load themes');
    }
  },
);

export const handler = resolver.getDefinitions();
