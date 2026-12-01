import type { AppRole, MenuKey } from '../../../shared/types';

/** Pure menu rule. The backend returns keys; the frontend only maps them to labels. */
export const resolveMenuForUser = (roles: readonly AppRole[]): readonly MenuKey[] => {
  // Settings belongs to Jira administrators, whether or not they are also HR admins.
  const settings: readonly MenuKey[] = roles.includes('JIRA_ADMIN') ? ['settings'] : [];
  return [...resolveSections(roles), ...settings];
};

const resolveSections = (roles: readonly AppRole[]): readonly MenuKey[] => {
  const has = (role: AppRole): boolean => roles.includes(role);

  if (has('HR_ADMIN')) {
    return ['insights', 'reviews', 'myReviews'];
  }
  if (has('MANAGER')) {
    return ['insights', 'myReviews'];
  }
  // The Definition (05 Navegación) gives My reviews to everyone, with or without a role.
  return ['myReviews'];
};
