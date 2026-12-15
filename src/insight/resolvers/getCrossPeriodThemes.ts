import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type {
  GetCrossPeriodThemesRequest,
  GetCrossPeriodThemesResponse,
  Result,
} from '../../shared/types';
import { getCrossPeriodThemes } from '../domain/services/getCrossPeriodThemes';
import { crossPeriodThemeDependencies, parseCrossPeriodFilter } from './crossPeriodDependencies';
import { guardInsightViewer } from './guardInsightViewer';

const NAME = 'getCrossPeriodThemes';
const resolver = new Resolver();

resolver.define<GetCrossPeriodThemesRequest, Result<GetCrossPeriodThemesResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const filter = parseCrossPeriodFilter(payload);
      if (!filter) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getCrossPeriodThemes(
        { ...filter, viewer: guard.value },
        crossPeriodThemeDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getCrossPeriodThemes failed', error);
      return err('INTERNAL_ERROR', 'Unable to load themes');
    }
  },
);

export const handler = resolver.getDefinitions();
