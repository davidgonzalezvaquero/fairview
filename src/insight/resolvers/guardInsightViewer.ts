import { isHrAdmin } from '../../identity/domain/services/requireHrAdmin';
import { jiraIdentityProvider } from '../../identity/infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../../identity/infrastructure/sqlAppConfigStore';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { InsightViewer } from '../domain/entities';

/**
 * Who is asking. It does not authorise by itself: the use case restricts a non HR admin to
 * the participants who report to them and rejects anyone without a team (D-04).
 */
export const guardInsightViewer = async (): Promise<Result<InsightViewer>> => {
  try {
    await runMigrations();
    const [identity, hrAccess] = await Promise.all([
      jiraIdentityProvider.getCurrentIdentity(),
      sqlAppConfigStore.getHrAccess(),
    ]);
    return ok({ actorAccountId: identity.accountId, isHrAdmin: isHrAdmin(identity, hrAccess) });
  } catch (error) {
    logError('Insight permission check failed', error);
    return err('INTERNAL_ERROR', 'Unable to verify permissions');
  }
};
