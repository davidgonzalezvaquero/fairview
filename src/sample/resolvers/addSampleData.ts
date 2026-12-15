import Resolver from '@forge/resolver';
import { logRejection } from '../../shared/resolvers/logFailure';
import { guardJiraAdmin } from '../../identity/resolvers/guardJiraAdmin';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { AddSampleDataRequest, AddSampleDataResponse, Result } from '../../shared/types';
import { addSampleData } from '../domain/services/addSampleData';
import { createSampleDataDependencies } from '../infrastructure/dependencies';

const NAME = 'addSampleData';

/** Untrusted payload: only `teamIds` is read, and only a list of non-empty strings counts. */
const readTeamIds = (payload: unknown): readonly string[] | undefined => {
  if (typeof payload !== 'object' || payload === null) return undefined;
  const teamIds = (payload as { readonly teamIds?: unknown }).teamIds;
  return Array.isArray(teamIds) &&
    teamIds.every((id): id is string => typeof id === 'string' && id.trim().length > 0)
    ? teamIds
    : undefined;
};

const resolver = new Resolver();

resolver.define<AddSampleDataRequest, Result<AddSampleDataResponse>>(NAME, async ({ payload }) => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const teamIds = readTeamIds(payload);
    if (!teamIds) return logRejection(NAME, err('VALIDATION_ERROR', 'Choose a team'));
    // The domain validates the rest (repeats, team count limit, known teams).
    const result = await addSampleData(
      { actorAccountId: guard.value.accountId, teamIds },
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
