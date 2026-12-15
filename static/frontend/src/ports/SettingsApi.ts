import type {
  AppConfigResponse,
  Result,
  SearchGroupsRequest,
  SearchGroupsResponse,
  SetHrGroupRequest,
  SettingsResponse,
} from '@shared/types';

/** Frontend port for the Settings screen (Jira administrators only). */
export interface SettingsApi {
  getSettings(): Promise<Result<SettingsResponse>>;
  searchGroups(request: SearchGroupsRequest): Promise<Result<SearchGroupsResponse>>;
  setHrGroup(request: SetHrGroupRequest): Promise<Result<AppConfigResponse>>;
}
