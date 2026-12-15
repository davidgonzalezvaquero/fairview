import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { guardJiraAdmin } from '../../identity/resolvers/guardJiraAdmin';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { EmptyRequest, RemoveSampleDataResponse, Result } from '../../shared/types';
import { removeSampleData } from '../domain/services/removeSampleData';
import { createSampleDataDependencies } from '../infrastructure/dependencies';

const NAME = 'removeSampleData';
const resolver = new Resolver();

resolver.define<EmptyRequest, Result<RemoveSampleDataResponse>>(NAME, async () => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const { samples } = createSampleDataDependencies();
    const result = await removeSampleData({ samples });
    if (result.ok) assertNoPeerAuthorLeak(result.value);
    return logRejection(NAME, result);
  } catch (error) {
    logError('removeSampleData failed', error);
    return err('INTERNAL_ERROR', "Sample data couldn't be removed. Try again.");
  }
});

export const handler = resolver.getDefinitions();
