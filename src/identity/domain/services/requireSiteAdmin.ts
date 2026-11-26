import type { JiraIdentity } from '../../../shared/types';
import { SITE_ADMIN_GROUP } from '../entities';

export const isSiteAdmin = (identity: JiraIdentity): boolean =>
  identity.groups.includes(SITE_ADMIN_GROUP);
