import type { AppRole, MenuKey } from '../../../shared/types';

/** What every person sees, before and outside the Admin group. */
const EVERYONE: readonly MenuKey[] = ['pendingReviews', 'myResults'];

/**
 * Pure menu rule. The backend returns keys; the frontend only maps them to labels.
 * The keys come in menu order: first the ones for everyone, then the Admin group.
 */
export const resolveMenuForUser = (roles: readonly AppRole[]): readonly MenuKey[] => {
  // Settings belongs to Jira administrators, whether or not they are also HR admins.
  const settings: readonly MenuKey[] = roles.includes('JIRA_ADMIN') ? ['settings'] : [];
  return [...EVERYONE, ...resolveAdminSections(roles), ...settings];
};

const resolveAdminSections = (roles: readonly AppRole[]): readonly MenuKey[] => {
  if (roles.includes('HR_ADMIN')) return ['insights', 'reviews'];
  // Managers read their team's results (D-04); the other roles have no Admin section.
  if (roles.includes('MANAGER')) return ['insights'];
  return [];
};
