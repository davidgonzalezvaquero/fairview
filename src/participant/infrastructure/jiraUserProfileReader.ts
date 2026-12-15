import api from '@forge/api';
import type { UserProfile, UserProfileReader } from '../domain/ports';
import { loadBulkUsers } from './jiraBulkUsers';

const AVATAR_SIZE = '48x48';

/**
 * Names and photos in one bulk lookup (50 users per request, never one request per user).
 * Jira always sends `avatarUrls`: the photo, or its default avatar when the user has none.
 */
export const jiraUserProfileReader: UserProfileReader = {
  async listProfiles(accountIds: readonly string[]): Promise<ReadonlyMap<string, UserProfile>> {
    const users = await loadBulkUsers(() => api.asUser(), accountIds);
    return new Map(
      users.flatMap((user) => {
        if (!user.accountId || !user.displayName?.trim()) return [];
        const avatarUrl = user.avatarUrls?.[AVATAR_SIZE];
        return [
          [
            user.accountId,
            { displayName: user.displayName, ...(avatarUrl && { avatarUrl }) },
          ] as const,
        ];
      }),
    );
  },
};
