import Resolver from '@forge/resolver';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result, SearchGroupsRequest, SearchGroupsResponse } from '../../shared/types';
import { jiraGroupDirectory } from '../infrastructure/jiraGroupDirectory';
import { guardJiraAdmin } from './guardJiraAdmin';

const resolver = new Resolver();

resolver.define<SearchGroupsRequest, Result<SearchGroupsResponse>>(
  'searchGroups',
  async ({ payload }) => {
    const guard = await guardJiraAdmin();
    if (!guard.ok) return guard;
    try {
      const query = typeof payload.query === 'string' ? payload.query.trim() : '';
      return ok({ groups: await jiraGroupDirectory.searchGroups(query) });
    } catch (error) {
      logError('searchGroups failed', error);
      return err('INTERNAL_ERROR', 'Unable to list groups');
    }
  },
);

export const handler = resolver.getDefinitions();
