import { invoke } from './prefetchedInvoke';
import type {
  GetMyResultDetailRequest,
  GetMyResultDetailResponse,
  GetMyResultsResponse,
  Result,
} from '@shared/types';
import type { MyResultsApi } from '../ports/MyResultsApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeMyResultsApi: MyResultsApi = {
  getMyResults: async (): Promise<Result<GetMyResultsResponse>> =>
    unwrapResponse(
      await invoke<Record<string, never>, Result<GetMyResultsResponse>>('getMyResults', {}),
    ),

  getMyResultDetail: async (
    request: GetMyResultDetailRequest,
  ): Promise<Result<GetMyResultDetailResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetMyResultDetailResponse>>(
        'getMyResultDetail',
        {
          ...request,
        },
      ),
    ),
};
