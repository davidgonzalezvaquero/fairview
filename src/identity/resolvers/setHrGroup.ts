import Resolver from '@forge/resolver';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type { AppConfigResponse, Result, SetHrGroupRequest } from '../../shared/types';
import { saveHrGroup } from '../domain/services/saveHrGroup';
import { jiraGroupDirectory } from '../infrastructure/jiraGroupDirectory';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';
import { guardJiraAdmin } from './guardJiraAdmin';

const resolver = new Resolver();

resolver.define<SetHrGroupRequest, Result<AppConfigResponse>>('setHrGroup', async ({ payload }) => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return guard;
  try {
    return await saveHrGroup(guard.value, payload.group, {
      config: sqlAppConfigStore,
      groups: jiraGroupDirectory,
    });
  } catch (error) {
    logError('setHrGroup failed', error);
    return err('INTERNAL_ERROR', 'Unable to save the HR group');
  }
});

export const handler = resolver.getDefinitions();
