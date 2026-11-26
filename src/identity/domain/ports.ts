import type { AppRole, JiraIdentity } from '../../shared/types';

/** Backend-only identity lookup. The UI never decides roles. */
export interface IdentityProvider {
  /** Reads the authenticated user from the product API, not from untrusted UI context. */
  getCurrentIdentity(): Promise<JiraIdentity>;
}

/** Roles that come from review participation (D-04 source still open for managers). */
export interface ParticipantRoleRepository {
  findRoles(accountId: string): Promise<readonly AppRole[]>;
}

/** HR group configuration. Defaults are applied by the domain, not by the adapter. */
export interface AppConfigStore {
  getHrGroup(): Promise<string | undefined>;
  setHrGroup(group: string): Promise<void>;
}
