import type {
  CloseReviewRequest,
  CloseReviewResponse,
  GetInsightsRequest,
  GetInsightsResponse,
  GetPersonAnswersRequest,
  GetPersonAnswersResponse,
  GetReviewSummariesRequest,
  GetReviewSummariesResponse,
  GetReviewThemesRequest,
  GetReviewThemesResponse,
  ListTeamReviewsResponse,
  Result,
} from '@shared/types';

/** Frontend port for FV-5 / FV-6b. Implementations live in `adapters`. */
export interface InsightsApi {
  getInsights(r: GetInsightsRequest): Promise<Result<GetInsightsResponse>>;
  getReviewSummaries(r: GetReviewSummariesRequest): Promise<Result<GetReviewSummariesResponse>>;
  getReviewThemes(r: GetReviewThemesRequest): Promise<Result<GetReviewThemesResponse>>;
  getPersonAnswers(r: GetPersonAnswersRequest): Promise<Result<GetPersonAnswersResponse>>;
  listTeamReviews(): Promise<Result<ListTeamReviewsResponse>>;
  closeReview(r: CloseReviewRequest): Promise<Result<CloseReviewResponse>>;
}
