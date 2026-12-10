import type {
  GetCrossPeriodInsightsRequest,
  GetCrossPeriodInsightsResponse,
  GetCrossPeriodSummariesRequest,
  GetCrossPeriodSummariesResponse,
  GetCrossPeriodThemesRequest,
  GetCrossPeriodThemesResponse,
  Result,
} from '@shared/types';

/** Frontend port for FV-9. Implementations live in `adapters`. */
export interface CrossPeriodInsightsApi {
  getCrossPeriodInsights(
    r: GetCrossPeriodInsightsRequest,
  ): Promise<Result<GetCrossPeriodInsightsResponse>>;
  getCrossPeriodSummaries(
    r: GetCrossPeriodSummariesRequest,
  ): Promise<Result<GetCrossPeriodSummariesResponse>>;
  getCrossPeriodThemes(
    r: GetCrossPeriodThemesRequest,
  ): Promise<Result<GetCrossPeriodThemesResponse>>;
}
