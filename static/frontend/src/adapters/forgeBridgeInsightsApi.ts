import { invoke } from '@forge/bridge';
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
import type { InsightsApi } from '../ports/InsightsApi';
import { notifyPendingChanged } from './notifyPendingChanged';
import { unwrapResponse } from './unwrapResponse';

// `invoke` needs an index-signature payload: interfaces that extend others are spread.
export const forgeBridgeInsightsApi: InsightsApi = {
  getInsights: async (request: GetInsightsRequest): Promise<Result<GetInsightsResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetInsightsResponse>>('getInsights', {
        ...request,
      }),
    ),

  getReviewSummaries: async (
    request: GetReviewSummariesRequest,
  ): Promise<Result<GetReviewSummariesResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetReviewSummariesResponse>>(
        'getReviewSummaries',
        { ...request },
      ),
    ),

  getReviewThemes: async (
    request: GetReviewThemesRequest,
  ): Promise<Result<GetReviewThemesResponse>> =>
    unwrapResponse(
      await invoke<Record<string, unknown>, Result<GetReviewThemesResponse>>('getReviewThemes', {
        ...request,
      }),
    ),

  getPersonAnswers: async (
    request: GetPersonAnswersRequest,
  ): Promise<Result<GetPersonAnswersResponse>> =>
    unwrapResponse(
      await invoke<GetPersonAnswersRequest, Result<GetPersonAnswersResponse>>(
        'getPersonAnswers',
        request,
      ),
    ),

  listTeamReviews: async (): Promise<Result<ListTeamReviewsResponse>> =>
    unwrapResponse(
      await invoke<Record<string, never>, Result<ListTeamReviewsResponse>>('listTeamReviews', {}),
    ),

  closeReview: async (request: CloseReviewRequest): Promise<Result<CloseReviewResponse>> =>
    notifyPendingChanged(
      unwrapResponse(
        await invoke<CloseReviewRequest, Result<CloseReviewResponse>>('closeReview', request),
      ),
    ),
};
