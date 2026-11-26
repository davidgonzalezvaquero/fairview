export type {
  AppRole,
  CurrentUser,
  CurrentUserView,
  JiraIdentity,
  MenuKey,
} from '../../shared/types';

/** Site administrator group used when no HR group has been configured yet. */
export const DEFAULT_HR_GROUP = 'administrators';

/** Site administrator group. Only these users may change the app configuration. */
export const SITE_ADMIN_GROUP = 'administrators';
