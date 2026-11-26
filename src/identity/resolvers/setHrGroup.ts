import Resolver from '@forge/resolver';
import { err, ok } from '../../shared/result';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import type { AppConfigResponse, Result, SetHrGroupRequest } from '../../shared/types';
import { isSiteAdmin } from '../domain/services/requireSiteAdmin';
import { jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';

const resolver = new Resolver();

resolver.define<SetHrGroupRequest, Result<AppConfigResponse>>('setHrGroup', async ({ payload }) => {
  try {
    await runMigrations();
    const identity = await jiraIdentityProvider.getCurrentIdentity();
    if (!isSiteAdmin(identity)) {
      return err('FORBIDDEN', 'Only Jira administrators can change the HR group');
    }

    const group = payload.group?.trim();
    if (!group) {
      return err('VALIDATION_ERROR', 'Group is required');
    }

    await sqlAppConfigStore.setHrGroup(group);
    return ok({ hrGroup: group });
  } catch (error) {
    console.error('setHrGroup failed', error);
    return err('INTERNAL_ERROR', 'Unable to save the HR group');
  }
});

export const handler = resolver.getDefinitions();
