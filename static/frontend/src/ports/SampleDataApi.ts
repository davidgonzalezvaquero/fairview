import type {
  AddSampleDataRequest,
  AddSampleDataResponse,
  GetSampleDataStatusRequest,
  RemoveSampleDataRequest,
  RemoveSampleDataResponse,
  Result,
  SampleDataStatusResponse,
} from '@shared/types';

/** Frontend port for the Sample data section of Settings (D-07). */
export interface SampleDataApi {
  getSampleDataStatus(
    request: GetSampleDataStatusRequest,
  ): Promise<Result<SampleDataStatusResponse>>;
  addSampleData(request: AddSampleDataRequest): Promise<Result<AddSampleDataResponse>>;
  removeSampleData(request: RemoveSampleDataRequest): Promise<Result<RemoveSampleDataResponse>>;
}
