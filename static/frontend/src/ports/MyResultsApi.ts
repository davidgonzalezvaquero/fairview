import type {
  GetMyResultDetailRequest,
  GetMyResultDetailResponse,
  GetMyResultsResponse,
  Result,
} from '@shared/types';

/** Frontend port for FV-8 `My results`. Implementations live in `adapters`. */
export interface MyResultsApi {
  getMyResults(): Promise<Result<GetMyResultsResponse>>;
  getMyResultDetail(r: GetMyResultDetailRequest): Promise<Result<GetMyResultDetailResponse>>;
}
