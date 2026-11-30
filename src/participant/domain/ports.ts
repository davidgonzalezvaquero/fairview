import type { Participant } from '../../shared/types';

export interface TeamDirectoryEntry {
  readonly id: string;
  readonly name: string;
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
 * Read-only view of Jira Teams and their members. Implemented with curated
 * Teamwork Graph queries; no Jira group is treated as a team (D-06).
 */
export interface TeamDirectoryGateway {
  listTeamsForUser(accountId: string): Promise<readonly TeamDirectoryEntry[]>;
  listTeamMembers(teamIds: readonly string[]): Promise<readonly TeamMemberEntry[]>;
  listManagers(accountIds: readonly string[]): Promise<readonly ManagerEntry[]>;
}

/** Current names of known users, whatever team they belong to today. */
export interface UserNameReader {
  listDisplayNames(accountIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

export interface ParticipantRepository {
  replaceParticipants(reviewId: string, participants: readonly Participant[]): Promise<void>;
  listParticipants(reviewId: string): Promise<readonly Participant[]>;
}
