import type { Result } from '../../shared/types';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { isHrAdmin } from '../domain/services/isHrAdmin';
import { jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';
import type { JiraIdentity } from '../../shared/types';

/** HR-admin guard shared by the resolvers of every entity: runs before any use case. */
export const guardHrAdmin = async (): Promise<Result<JiraIdentity>> => {
  try {
    await runMigrations();
    const [identity, hrAccess] = await Promise.all([
      jiraIdentityProvider.getCurrentIdentity(),
      sqlAppConfigStore.getHrAccess(),
    ]);
    if (!isHrAdmin(identity, hrAccess)) {
      return err('FORBIDDEN', 'Only HR admins can manage reviews');
    }
    return ok(identity);
  } catch (error) {
    logError('HR permission check failed', error);
    return err('INTERNAL_ERROR', 'Unable to verify permissions');
  }
};
