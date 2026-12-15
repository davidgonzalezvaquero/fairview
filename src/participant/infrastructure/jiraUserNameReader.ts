import api from '@forge/api';
import type { UserNameReader } from '../domain/ports';
import { loadBulkUsers, type JiraClient } from './jiraBulkUsers';

/** A user Jira does not return, or without a name, has no entry. */
export const createUserNameReader = (client: JiraClient): UserNameReader => ({
  async listDisplayNames(accountIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const users = await loadBulkUsers(client, accountIds);
    return new Map(
      users.flatMap((user) =>
        user.accountId && user.displayName?.trim()
          ? [[user.accountId, user.displayName] as const]
          : [],
      ),
    );
  },
});

/** Reads as the current user. */
export const jiraUserNameReader: UserNameReader = createUserNameReader(() => api.asUser());
