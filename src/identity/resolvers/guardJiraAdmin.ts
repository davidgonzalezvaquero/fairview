import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { JiraIdentity, Result } from '../../shared/types';
import { jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';

/** Settings guard: the app configuration belongs to Jira administrators. */
export const guardJiraAdmin = async (): Promise<Result<JiraIdentity>> => {
  try {
    await runMigrations();
    const identity = await jiraIdentityProvider.getCurrentIdentity();
    return identity.isJiraAdmin
      ? ok(identity)
      : err('FORBIDDEN', 'Only Jira administrators can change settings');
  } catch (error) {
    logError('Jira administrator check failed', error);
    return err('INTERNAL_ERROR', 'Unable to verify permissions');
  }
};
