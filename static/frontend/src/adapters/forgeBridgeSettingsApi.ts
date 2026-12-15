import { invoke } from './prefetchedInvoke';
import type {
  AppConfigResponse,
  Result,
  SearchGroupsRequest,
  SearchGroupsResponse,
  SetHrGroupRequest,
  SettingsResponse,
} from '@shared/types';
import type { SettingsApi } from '../ports/SettingsApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeSettingsApi: SettingsApi = {
  getSettings: async (): Promise<Result<SettingsResponse>> =>
    unwrapResponse(
      await invoke<Record<string, never>, Result<SettingsResponse>>('getSettings', {}),
    ),

  searchGroups: async (request: SearchGroupsRequest): Promise<Result<SearchGroupsResponse>> =>
    unwrapResponse(
      await invoke<SearchGroupsRequest, Result<SearchGroupsResponse>>('searchGroups', request),
    ),

  setHrGroup: async (request: SetHrGroupRequest): Promise<Result<AppConfigResponse>> =>
    unwrapResponse(
      await invoke<SetHrGroupRequest, Result<AppConfigResponse>>('setHrGroup', request),
    ),
};
