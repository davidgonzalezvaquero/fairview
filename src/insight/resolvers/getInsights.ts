import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { GetInsightsRequest, GetInsightsResponse, Result } from '../../shared/types';
import { getInsights } from '../domain/services/getInsights';
import { insightReadDependencies } from './dependencies';
import { guardInsightViewer } from './guardInsightViewer';
import { parsePayload } from './parsePayload';

const NAME = 'getInsights';
const resolver = new Resolver();

resolver.define<GetInsightsRequest, Result<GetInsightsResponse>>(NAME, async ({ payload }) => {
  const guard = await guardInsightViewer();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const input = parsePayload(payload, ['reviewId'], ['teamId', 'projectKey']);
    if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
    const result = await getInsights({ ...input, viewer: guard.value }, insightReadDependencies);
    if (result.ok) assertNoPeerAuthorLeak(result.value);
    return logRejection(NAME, result);
  } catch (error) {
    logError('getInsights failed', error);
    return err('INTERNAL_ERROR', 'Unable to load insights');
  }
});

export const handler = resolver.getDefinitions();
