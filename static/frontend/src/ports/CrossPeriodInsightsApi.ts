import type {
  GetCrossPeriodInsightsRequest,
  GetCrossPeriodInsightsResponse,
  GetCrossPeriodThemesRequest,
  GetCrossPeriodThemesResponse,
  Result,
} from '@shared/types';

/** Frontend port for FV-9. Implementations live in `adapters`. */
export interface CrossPeriodInsightsApi {
  getCrossPeriodInsights(
    r: GetCrossPeriodInsightsRequest,
  ): Promise<Result<GetCrossPeriodInsightsResponse>>;
  getCrossPeriodThemes(
    r: GetCrossPeriodThemesRequest,
  ): Promise<Result<GetCrossPeriodThemesResponse>>;
}
