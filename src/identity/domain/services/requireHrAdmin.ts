import type { HrAccessSettings, JiraIdentity } from '../../../shared/types';

/**
 * HR permission is decided in the resolver, never in the UI. An HR admin is whoever meets any
 * checked option: the fixed "Jira administrators" option or membership of a chosen group (D-06).
 */
export const isHrAdmin = (identity: JiraIdentity, access: HrAccessSettings): boolean =>
  (access.includeJiraAdmins && identity.isJiraAdmin === true) ||
  access.hrGroups.some((group) => identity.groups.includes(group));
