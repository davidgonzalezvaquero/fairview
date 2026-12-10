import { invoke } from './prefetchedInvoke';
import type {
  AddSampleDataRequest,
  AddSampleDataResponse,
  GetSampleDataStatusRequest,
  RemoveSampleDataRequest,
  RemoveSampleDataResponse,
  Result,
  SampleDataStatusResponse,
} from '@shared/types';
import type { SampleDataApi } from '../ports/SampleDataApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeSampleDataApi: SampleDataApi = {
  getSampleDataStatus: async (
    request: GetSampleDataStatusRequest,
  ): Promise<Result<SampleDataStatusResponse>> =>
    unwrapResponse(
      await invoke<GetSampleDataStatusRequest, Result<SampleDataStatusResponse>>(
        'getSampleDataStatus',
        request,
      ),
    ),

  addSampleData: async (request: AddSampleDataRequest): Promise<Result<AddSampleDataResponse>> =>
    unwrapResponse(
      await invoke<AddSampleDataRequest, Result<AddSampleDataResponse>>('addSampleData', request),
    ),

  removeSampleData: async (
    request: RemoveSampleDataRequest,
  ): Promise<Result<RemoveSampleDataResponse>> =>
    unwrapResponse(
      await invoke<RemoveSampleDataRequest, Result<RemoveSampleDataResponse>>(
        'removeSampleData',
        request,
      ),
    ),
};
