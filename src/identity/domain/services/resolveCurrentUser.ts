import type { AppRole, CurrentUserView, JiraIdentity } from '../../../shared/types';
import type { AppConfigStore, ParticipantRoleRepository } from '../ports';
import { isHrAdmin } from './requireHrAdmin';
import { resolveMenuForUser } from './resolveMenuForUser';

export interface ResolveCurrentUserDependencies {
  readonly config: AppConfigStore;
  readonly participants: ParticipantRoleRepository;
}

/** Resolve roles from authoritative identity plus persisted app data. */
export const resolveCurrentUser = async (
  identity: JiraIdentity,
  dependencies: ResolveCurrentUserDependencies,
): Promise<CurrentUserView> => {
  const [hrAccess, participantRoles] = await Promise.all([
    dependencies.config.getHrAccess(),
    dependencies.participants.findRoles(identity.accountId),
  ]);
  const adminRoles: AppRole[] = [];
  if (isHrAdmin(identity, hrAccess)) adminRoles.push('HR_ADMIN');
  if (identity.isJiraAdmin) adminRoles.push('JIRA_ADMIN');
  const roles = Array.from(new Set<AppRole>([...adminRoles, ...participantRoles]));

  return {
    accountId: identity.accountId,
    roles,
    menu: resolveMenuForUser(roles),
  };
};
