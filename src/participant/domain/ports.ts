import type { Participant } from '../../shared/types';

export interface TeamDirectoryEntry {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string;
  readonly description?: string;
}

export interface TeamMemberEntry {
  readonly accountId: string;
  readonly displayName: string;
  readonly teamId: string;
}

export interface ManagerEntry {
  readonly accountId: string;
  readonly managerAccountId?: string;
  readonly managerDisplayName?: string;
}

/**
 * Read-only view of Jira Teams and their members. Implemented with Teamwork Graph
 * queries; no Jira group is treated as a team (D-06).
 */
export interface TeamDirectoryGateway {
  listTeams(): Promise<readonly TeamDirectoryEntry[]>;
  listTeamMembers(teamIds: readonly string[]): Promise<readonly TeamMemberEntry[]>;
  listManagers(accountIds: readonly string[]): Promise<readonly ManagerEntry[]>;
}

/** Current names of known users, whatever team they belong to today. */
export interface UserNameReader {
  listDisplayNames(accountIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

export interface UserProfile {
  readonly displayName: string;
  /** Photo from the Jira instance, or Jira's default avatar. */
  readonly avatarUrl?: string;
}

/** Current names and photos of known users, in one bulk lookup. */
export interface UserProfileReader {
  listProfiles(accountIds: readonly string[]): Promise<ReadonlyMap<string, UserProfile>>;
}

/** Jira users the current user can pick as a manager. Active Atlassian accounts only. */
export interface UserSearch {
  searchUsers(query: string): Promise<readonly { accountId: string; displayName: string }[]>;
  /** The first active people of the site, shown before anything is typed. */
  listUsers(): Promise<readonly { accountId: string; displayName: string }[]>;
}

export interface ParticipantRepository {
  replaceParticipants(reviewId: string, participants: readonly Participant[]): Promise<void>;
  listParticipants(reviewId: string): Promise<readonly Participant[]>;
  /** Sets or, without `managerAccountId`, clears the manager of one participant. */
  setManager(reviewId: string, accountId: string, managerAccountId?: string): Promise<void>;
}
