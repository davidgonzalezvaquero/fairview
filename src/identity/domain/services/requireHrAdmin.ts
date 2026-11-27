import type { JiraIdentity } from '../../../shared/types';
import { DEFAULT_HR_GROUP } from '../entities';

/** HR permission is decided in the resolver, never in the UI. */
export const isHrAdmin = (identity: JiraIdentity, configuredGroup?: string): boolean =>
  identity.groups.includes(configuredGroup?.trim() || DEFAULT_HR_GROUP);
