import Resolver from '@forge/resolver';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { EmptyRequest, Result, SettingsResponse } from '../../shared/types';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';
import { guardJiraAdmin } from './guardJiraAdmin';

const resolver = new Resolver();

resolver.define<EmptyRequest, Result<SettingsResponse>>('getSettings', async () => {
  const guard = await guardJiraAdmin();
  if (!guard.ok) return guard;
  try {
    return ok({ hrGroup: await sqlAppConfigStore.getHrGroup() });
  } catch (error) {
    logError('getSettings failed', error);
    return err('INTERNAL_ERROR', 'Unable to load the settings');
  }
});

export const handler = resolver.getDefinitions();
