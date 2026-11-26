import type { AppRole, CurrentUserView, JiraIdentity } from '../../../shared/types';
import type { AppConfigStore, ParticipantRoleRepository } from '../ports';
import { DEFAULT_HR_GROUP } from '../entities';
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
  const [configuredGroup, participantRoles] = await Promise.all([
    dependencies.config.getHrGroup(),
    dependencies.participants.findRoles(identity.accountId),
  ]);
  const hrGroup = configuredGroup?.trim() || DEFAULT_HR_GROUP;
  const roles: readonly AppRole[] = identity.groups.includes(hrGroup)
    ? Array.from(new Set<AppRole>(['HR_ADMIN', ...participantRoles]))
    : participantRoles;

  return {
    accountId: identity.accountId,
    roles,
    menu: resolveMenuForUser(roles),
  };
};
