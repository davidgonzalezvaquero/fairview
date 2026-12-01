import type { JiraIdentity } from '../../../shared/types';

/**
 * HR permission is decided in the resolver, never in the UI. Without a configured group,
 * Jira administrators are the HR admins (D-06).
 */
export const isHrAdmin = (identity: JiraIdentity, configuredGroup?: string): boolean => {
  const group = configuredGroup?.trim();
  return group ? identity.groups.includes(group) : identity.isJiraAdmin === true;
};
