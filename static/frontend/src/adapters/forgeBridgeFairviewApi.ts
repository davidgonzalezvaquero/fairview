import { invoke } from '@forge/bridge';
import type {
  AppConfigResponse,
  CurrentUserView,
  HealthRequest,
  HealthResponse,
  Result,
  SetHrGroupRequest,
} from '@shared/types';
import type { FairviewApi } from '../ports/FairviewApi';

/** @forge/bridge may wrap the resolver result in `{ body, metadata }`. */
const unwrapResponse = <T>(response: T | { body: T }): T => {
  if (response && typeof response === 'object' && 'body' in response) {
    return (response as { body: T }).body;
  }
  return response;
};

export const forgeBridgeFairviewApi: FairviewApi = {
  health: async (request?: HealthRequest): Promise<Result<HealthResponse>> =>
    unwrapResponse(await invoke<HealthRequest, Result<HealthResponse>>('health', request ?? {})),

  getCurrentUser: async (): Promise<Result<CurrentUserView>> =>
    unwrapResponse(await invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {})),

  setHrGroup: async (request: SetHrGroupRequest): Promise<Result<AppConfigResponse>> =>
    unwrapResponse(
      await invoke<SetHrGroupRequest, Result<AppConfigResponse>>('setHrGroup', request),
    ),
};
