import { err, ok } from '../../../shared/result';
import type { AppConfigResponse, JiraIdentity, Result } from '../../../shared/types';
import type { AppConfigStore, GroupDirectory } from '../ports';

export interface SaveHrGroupDependencies {
  readonly config: AppConfigStore;
  readonly groups: GroupDirectory;
}

export interface RequestedHrAccess {
  readonly hrGroups?: unknown;
  readonly includeJiraAdmins?: unknown;
}

const isStringList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/**
 * Only Jira administrators choose who the HR admins are: the fixed "Jira administrators"
 * option and/or existing Jira groups, at least one option checked (D-06).
 */
export const saveHrGroup = async (
  identity: JiraIdentity,
  requested: RequestedHrAccess | undefined,
  dependencies: SaveHrGroupDependencies,
): Promise<Result<AppConfigResponse>> => {
  if (!identity.isJiraAdmin) {
    return err('FORBIDDEN', 'Only Jira administrators can change the HR admin settings');
  }
  const includeJiraAdmins = requested?.includeJiraAdmins;
  const rawGroups = requested?.hrGroups;
  if (typeof includeJiraAdmins !== 'boolean') {
    return err('VALIDATION_ERROR', 'Jira administrators option is required');
  }
  if (!isStringList(rawGroups)) {
    return err('VALIDATION_ERROR', 'Groups must be a list of names');
  }
  const hrGroups = Array.from(
    new Set(rawGroups.map((group) => group.trim()).filter((group) => group !== '')),
  );
  if (!includeJiraAdmins && hrGroups.length === 0) {
    return err('VALIDATION_ERROR', 'Choose at least one option');
  }

  for (const group of hrGroups) {
    const matches = await dependencies.groups.searchGroups(group);
    if (!matches.includes(group)) return err('VALIDATION_ERROR', 'Group not found');
  }

  const access = { hrGroups, includeJiraAdmins };
  await dependencies.config.setHrAccess(access);
  return ok(access);
};
