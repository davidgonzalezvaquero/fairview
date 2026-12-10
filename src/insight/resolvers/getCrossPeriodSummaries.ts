import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type {
  GetCrossPeriodSummariesRequest,
  GetCrossPeriodSummariesResponse,
  Result,
} from '../../shared/types';
import { getCrossPeriodSummaries } from '../domain/services/getCrossPeriodSummaries';
import { crossPeriodSummaryDependencies, parseCrossPeriodFilter } from './crossPeriodDependencies';
import { guardInsightViewer } from './guardInsightViewer';

const NAME = 'getCrossPeriodSummaries';
const resolver = new Resolver();

/** Called apart from `getCrossPeriodInsights`: the page shows its numbers while this one waits. */
resolver.define<GetCrossPeriodSummariesRequest, Result<GetCrossPeriodSummariesResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const filter = parseCrossPeriodFilter(payload);
      if (!filter) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getCrossPeriodSummaries(
        { ...filter, viewer: guard.value },
        crossPeriodSummaryDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getCrossPeriodSummaries failed', error);
      return err('INTERNAL_ERROR', 'Unable to load summaries');
    }
  },
);

export const handler = resolver.getDefinitions();
