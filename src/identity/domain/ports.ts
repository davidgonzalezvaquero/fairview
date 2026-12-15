import type { AppRole, HrAccessSettings, JiraIdentity } from '../../shared/types';

/** Backend-only identity lookup. The UI never decides roles. */
export interface IdentityProvider {
  /** Reads the authenticated user from the product API, not from untrusted UI context. */
  getCurrentIdentity(): Promise<JiraIdentity>;
}

/** Roles that come from review participation (D-04 source still open for managers). */
export interface ParticipantRoleRepository {
  findRoles(accountId: string): Promise<readonly AppRole[]>;
}

/** Jira groups the HR group can be chosen from. */
export interface GroupDirectory {
  /** Group names matching the text, as the current user sees them. */
  searchGroups(query: string): Promise<readonly string[]>;
}

/** HR access configuration. A missing stored value is defaulted by the adapter reading it. */
export interface AppConfigStore {
  getHrAccess(): Promise<HrAccessSettings>;
  setHrAccess(access: HrAccessSettings): Promise<void>;
}
