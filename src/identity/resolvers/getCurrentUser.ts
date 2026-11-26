import Resolver from '@forge/resolver';
import { err, ok } from '../../shared/result';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import type { EmptyRequest, GetCurrentUserResponse, Result } from '../../shared/types';
import { resolveCurrentUser } from '../domain/services/resolveCurrentUser';
import { jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../infrastructure/sqlAppConfigStore';
import { sqlParticipantRoleRepository } from '../infrastructure/sqlParticipantRoleRepository';

const resolver = new Resolver();

resolver.define<EmptyRequest, Result<GetCurrentUserResponse>>('getCurrentUser', async () => {
  try {
    await runMigrations();
    const identity = await jiraIdentityProvider.getCurrentIdentity();
    const user = await resolveCurrentUser(identity, {
      config: sqlAppConfigStore,
      participants: sqlParticipantRoleRepository,
    });
    // eslint-disable-next-line no-console
    console.info('Fairview current user resolved', { roles: user.roles, menu: user.menu });
    return ok(user);
  } catch (error) {
    console.error('getCurrentUser failed', error);
    return err('INTERNAL_ERROR', 'Unable to resolve the current user');
  }
});

export const handler = resolver.getDefinitions();
