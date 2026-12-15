import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result, SearchUsersRequest, SearchUsersResponse } from '../../shared/types';
import { searchUsers } from '../domain/services/searchUsers';
import { jiraUserSearch } from '../infrastructure/jiraUserSearch';

const resolver = new Resolver();

resolver.define<SearchUsersRequest, Result<SearchUsersResponse>>(
  'searchUsers',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) {
      console.error('searchUsers rejected', guard.error.code);
      return guard;
    }
    const query: unknown = payload?.query;
    if (typeof query !== 'string') {
      console.error('searchUsers rejected', 'VALIDATION_ERROR');
      return err('VALIDATION_ERROR', 'Invalid request');
    }
    try {
      return ok({ users: await searchUsers(query, { users: jiraUserSearch }) });
    } catch (error) {
      logError('searchUsers failed', error);
      return err('INTERNAL_ERROR', 'Unable to search users');
    }
  },
);

export const handler = resolver.getDefinitions();
