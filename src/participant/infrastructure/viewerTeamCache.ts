import { getAppContext } from '@forge/api';
import { logError } from '../../shared/logError';
import type { TeamDirectoryEntry, TeamDirectoryGateway } from '../domain/ports';
import { teamworkGraphTeamDirectory } from './teamworkGraphTeamDirectory';

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 100;
/** After a failed read, the last good value is served this long before reading again. */
const STALE_RETRY_MS = 30 * 1000;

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
 * sees their own teams. Concurrent calls share one read. When a read fails, the last good
 * value is served and the read is tried again after a short wait: Teamwork Graph answers
 * 503 and rate limits that a page should not turn into an error. With no good value, the
 * failure is not kept. Outside the Forge runtime (no installation) nothing is cached.
 */
export const createViewerCache = <T>(
  ttlMs = TTL_MS,
  now: () => number = Date.now,
  installation: () => string | undefined = currentInstallation,
): ViewerCache<T> => {
  const entries = new Map<string, Entry<T>>();
  const lastGood = new Map<string, T>();

  const store = <V>(map: Map<string, V>, key: string, value: V): void => {
    map.delete(key);
    map.set(key, value);
    if (map.size > MAX_ENTRIES) {
      const oldest = map.keys().next().value;
      if (oldest !== undefined) map.delete(oldest);
    }
  };

  return (viewerAccountId, load) => {
    const site = installation();
    if (!site) return load();
    const key = `${site}:${viewerAccountId}`;
    const cached = entries.get(key);
    if (cached && cached.expiresAt > now()) return cached.value;

    const value: Promise<T> = load().then(
      (result) => {
        store(lastGood, key, result);
        return result;
      },
      (error: unknown) => {
        const isCurrent = entries.get(key)?.value === value;
        if (lastGood.has(key)) {
          logError('Teamwork Graph read failed, last good value served', error);
          if (isCurrent) {
            store(entries, key, { expiresAt: now() + Math.min(ttlMs, STALE_RETRY_MS), value });
          }
          return lastGood.get(key) as T;
        }
        if (isCurrent) entries.delete(key);
        throw error;
      },
    );
    store(entries, key, { expiresAt: now() + ttlMs, value });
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
