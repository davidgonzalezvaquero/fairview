import { err, ok } from '../../../shared/result';
import type { AppConfigResponse, JiraIdentity, Result } from '../../../shared/types';
import type { AppConfigStore, GroupDirectory } from '../ports';

export interface SaveHrGroupDependencies {
  readonly config: AppConfigStore;
  readonly groups: GroupDirectory;
}

/** Only Jira administrators choose the HR group, and only among existing groups (D-06). */
export const saveHrGroup = async (
  identity: JiraIdentity,
  requested: unknown,
  dependencies: SaveHrGroupDependencies,
): Promise<Result<AppConfigResponse>> => {
  if (!identity.isJiraAdmin) {
    return err('FORBIDDEN', 'Only Jira administrators can change the HR group');
  }
  const group = typeof requested === 'string' ? requested.trim() : '';
  if (!group) return err('VALIDATION_ERROR', 'Group is required');

  const matches = await dependencies.groups.searchGroups(group);
  if (!matches.includes(group)) return err('VALIDATION_ERROR', 'Group not found');

  await dependencies.config.setHrGroup(group);
  return ok({ hrGroup: group });
};
