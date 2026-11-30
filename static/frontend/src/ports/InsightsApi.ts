import type {
  CloseReviewRequest,
  CloseReviewResponse,
  GetInsightsRequest,
  GetInsightsResponse,
  GetPersonAnswersRequest,
  GetPersonAnswersResponse,
  GetReviewThemesRequest,
  GetReviewThemesResponse,
  Result,
} from '@shared/types';

/** Frontend port for FV-5 / FV-6b. Implementations live in `adapters`. */
export interface InsightsApi {
  getInsights(r: GetInsightsRequest): Promise<Result<GetInsightsResponse>>;
  getReviewThemes(r: GetReviewThemesRequest): Promise<Result<GetReviewThemesResponse>>;
  getPersonAnswers(r: GetPersonAnswersRequest): Promise<Result<GetPersonAnswersResponse>>;
  closeReview(r: CloseReviewRequest): Promise<Result<CloseReviewResponse>>;
}
