import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { guardJiraAdmin } from '../../identity/resolvers/guardJiraAdmin';
import { parsePayload } from '../../insight/resolvers/parsePayload';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { AddSampleDataRequest, AddSampleDataResponse, Result } from '../../shared/types';
import { addSampleData } from '../domain/services/addSampleData';
import { createSampleDataDependencies } from '../infrastructure/dependencies';

const NAME = 'addSampleData';
const resolver = new Resolver();

resolver.define<AddSampleDataRequest, Result<AddSampleDataResponse>>(NAME, async ({ payload }) => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const input = parsePayload(payload, ['teamId']);
    if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Choose a team'));
    const result = await addSampleData(
      { actorAccountId: guard.value.accountId, teamId: input.teamId },
      createSampleDataDependencies(),
    );
    if (result.ok) assertNoPeerAuthorLeak(result.value);
    return logRejection(NAME, result);
  } catch (error) {
    logError('addSampleData failed', error);
    return err('INTERNAL_ERROR', "Sample data couldn't be added. Nothing was saved. Try again.");
  }
});

export const handler = resolver.getDefinitions();
