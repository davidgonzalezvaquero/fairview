import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type {
  GetCrossPeriodInsightsRequest,
  GetCrossPeriodInsightsResponse,
  Result,
} from '../../shared/types';
import { getCrossPeriodInsights } from '../domain/services/getCrossPeriodInsights';
import { crossPeriodDependencies, parseCrossPeriodFilter } from './crossPeriodDependencies';
import { guardInsightViewer } from './guardInsightViewer';

const NAME = 'getCrossPeriodInsights';
const resolver = new Resolver();

resolver.define<GetCrossPeriodInsightsRequest, Result<GetCrossPeriodInsightsResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const filter = parseCrossPeriodFilter(payload);
      if (!filter) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getCrossPeriodInsights(
        { ...filter, viewer: guard.value },
        crossPeriodDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getCrossPeriodInsights failed', error);
      return err('INTERNAL_ERROR', 'Unable to load insights');
    }
  },
);

export const handler = resolver.getDefinitions();
