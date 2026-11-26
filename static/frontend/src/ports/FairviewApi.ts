import type {
  AppConfigResponse,
  CurrentUserView,
  HealthRequest,
  HealthResponse,
  Result,
  SetHrGroupRequest,
} from '@shared/types';

/** Frontend port. Implementations live in `adapters`, never in components. */
export interface FairviewApi {
  health(request?: HealthRequest): Promise<Result<HealthResponse>>;
  getCurrentUser(): Promise<Result<CurrentUserView>>;
  setHrGroup(request: SetHrGroupRequest): Promise<Result<AppConfigResponse>>;
}
