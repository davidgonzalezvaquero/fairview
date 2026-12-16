import Resolver from '@forge/resolver';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import type { EmptyRequest, GetCurrentUserResponse, Result } from '../../shared/types';
import { countMyPendingReviews } from '../../answer/domain/services/countMyPendingReviews';
import { sqlPendingWorkRepository } from '../../answer/infrastructure/sqlPendingWorkRepository';
import { resolveCurrentUser } from '../domain/services/resolveCurrentUser';
import { JiraUnavailableError, jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';
import { sqlParticipantRoleRepository } from '../infrastructure/sqlParticipantRoleRepository';

const resolver = new Resolver();

/** The badge is a courtesy: if the count fails, the menu still loads without it. */
const pendingCountOf = async (accountId: string): Promise<number> => {
  try {
    return await countMyPendingReviews(
      { actorAccountId: accountId },
      { pendingWork: sqlPendingWorkRepository },
    );
  } catch (error) {
    logError('getCurrentUser: pending count unavailable', error);
    return 0;
  }
};

/** Every screen asks for this first, so the client retries it while the database is set up. */
resolver.define<EmptyRequest, Result<GetCurrentUserResponse>>('getCurrentUser', async () => {
  try {
    await runMigrations();
  } catch (error) {
    logError('getCurrentUser: migrations not finished', error);
    return err('NOT_READY', 'Fairview is still getting ready');
  }
  try {
    const identity = await jiraIdentityProvider.getCurrentIdentity();
    const user = await resolveCurrentUser(identity, {
      config: sqlAppConfigStore,
      participants: sqlParticipantRoleRepository,
    });
    return ok({ ...user, pendingCount: await pendingCountOf(identity.accountId) });
  } catch (error) {
    logError('getCurrentUser failed', error);
    if (error instanceof JiraUnavailableError) {
      return err(
        'JIRA_UNAVAILABLE',
        'Fairview needs to be installed in Jira on this site. Ask a site admin to install it in Jira, then try again.',
      );
    }
    return err('INTERNAL_ERROR', 'Unable to resolve the current user');
  }
});

export const handler = resolver.getDefinitions();
