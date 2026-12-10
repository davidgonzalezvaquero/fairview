import { invoke } from '@forge/bridge';
import type {
  GetCrossPeriodInsightsRequest,
  GetCrossPeriodInsightsResponse,
  GetCrossPeriodSummariesRequest,
  GetCrossPeriodSummariesResponse,
  GetCrossPeriodThemesRequest,
  GetCrossPeriodThemesResponse,
  Result,
} from '@shared/types';
import type { CrossPeriodInsightsApi } from '../ports/CrossPeriodInsightsApi';
import { unwrapResponse } from './unwrapResponse';

// `invoke` needs an index-signature payload: interfaces are spread.
export const forgeBridgeCrossPeriodApi: CrossPeriodInsightsApi = {
  getCrossPeriodInsights: async (
    request: GetCrossPeriodInsightsRequest,
  ): Promise<Result<GetCrossPeriodInsightsResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetCrossPeriodInsightsResponse>>(
        'getCrossPeriodInsights',
        { ...request },
      ),
    ),

  getCrossPeriodSummaries: async (
    request: GetCrossPeriodSummariesRequest,
  ): Promise<Result<GetCrossPeriodSummariesResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetCrossPeriodSummariesResponse>>(
        'getCrossPeriodSummaries',
        { ...request },
      ),
    ),

  getCrossPeriodThemes: async (
    request: GetCrossPeriodThemesRequest,
  ): Promise<Result<GetCrossPeriodThemesResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetCrossPeriodThemesResponse>>(
        'getCrossPeriodThemes',
        { ...request },
      ),
    ),
};
