import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { guardJiraAdmin } from '../../identity/resolvers/guardJiraAdmin';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { EmptyRequest, Result, SampleDataStatusResponse } from '../../shared/types';
import { getSampleDataStatus } from '../domain/services/getSampleDataStatus';
import { createSampleDataDependencies } from '../infrastructure/dependencies';

const NAME = 'getSampleDataStatus';
const resolver = new Resolver();

resolver.define<EmptyRequest, Result<SampleDataStatusResponse>>(NAME, async () => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const { directory, samples } = createSampleDataDependencies();
    const result = await getSampleDataStatus({ directory, samples });
    if (result.ok) assertNoPeerAuthorLeak(result.value);
    return logRejection(NAME, result);
  } catch (error) {
    logError('getSampleDataStatus failed', error);
    return err('INTERNAL_ERROR', 'Unable to load the sample data options');
  }
});

export const handler = resolver.getDefinitions();
