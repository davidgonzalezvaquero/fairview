import { invoke } from './prefetchedInvoke';
import type {
  GetCrossPeriodInsightsRequest,
  GetCrossPeriodInsightsResponse,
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
