import { getAppContext } from '@forge/api';
import type { TeamDirectoryEntry, TeamDirectoryGateway } from '../domain/ports';
import { teamworkGraphTeamDirectory } from './teamworkGraphTeamDirectory';

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 100;

interface Entry<T> {
  readonly expiresAt: number;
  readonly value: Promise<T>;
}

export type ViewerCache<T> = (viewerAccountId: string, load: () => Promise<T>) => Promise<T>;

/** A warm function instance can serve other sites, so the site is part of the key. */
const currentInstallation = (): string | undefined => {
  try {
    return getAppContext().installationAri.toString();
  } catch {
    return undefined;
  }
};

/**
 * Keeps a Teamwork Graph read for a few minutes, per site and per user: each user only
 * sees their own teams. Concurrent calls share one read, and a failed read is not kept.
 * Outside the Forge runtime (no installation) nothing is cached.
 */
export const createViewerCache = <T>(
  ttlMs = TTL_MS,
  now: () => number = Date.now,
  installation: () => string | undefined = currentInstallation,
): ViewerCache<T> => {
  const entries = new Map<string, Entry<T>>();
  return (viewerAccountId, load) => {
    const site = installation();
    if (!site) return load();
    const key = `${site}:${viewerAccountId}`;
    const cached = entries.get(key);
    if (cached && cached.expiresAt > now()) return cached.value;

    const value: Promise<T> = load().catch((error: unknown) => {
      if (entries.get(key)?.value === value) entries.delete(key);
      throw error;
    });
    entries.delete(key);
    entries.set(key, { expiresAt: now() + ttlMs, value });
    if (entries.size > MAX_ENTRIES) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }
    return value;
  };
};

const teamsCache = createViewerCache<readonly TeamDirectoryEntry[]>();

/** Every team the user can see, read at most once every few minutes. */
export const listTeamsFor = (viewerAccountId: string): Promise<readonly TeamDirectoryEntry[]> =>
  teamsCache(viewerAccountId, () => teamworkGraphTeamDirectory.listTeams());

/** The Teamwork Graph directory with the team list cached for this user. */
export const teamDirectoryFor = (viewerAccountId: string): TeamDirectoryGateway => ({
  listTeams: () => listTeamsFor(viewerAccountId),
  listTeamMembers: (teamIds) => teamworkGraphTeamDirectory.listTeamMembers(teamIds),
  listManagers: (accountIds) => teamworkGraphTeamDirectory.listManagers(accountIds),
});
