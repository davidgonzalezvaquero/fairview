import { invoke } from './prefetchedInvoke';
import type {
  CurrentUserView,
  GetReviewRequest,
  GetReviewResponse,
  HealthRequest,
  HealthResponse,
  ListReviewsRequest,
  ListReviewsResponse,
  ListCompetenciesResponse,
  ListTeamsResponse,
  RemovePeerRequest,
  RemovePeerResponse,
  Result,
  SaveDraftReviewRequest,
  SaveDraftReviewResponse,
  SearchUsersRequest,
  SearchUsersResponse,
  SetManagerRequest,
  SetManagerResponse,
  SuggestQuestionsRequest,
  SuggestQuestionsResponse,
} from '@shared/types';
import type { FairviewApi } from '../ports/FairviewApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeFairviewApi: FairviewApi = {
  health: async (request?: HealthRequest): Promise<Result<HealthResponse>> =>
    unwrapResponse(await invoke<HealthRequest, Result<HealthResponse>>('health', request ?? {})),

  getCurrentUser: async (): Promise<Result<CurrentUserView>> =>
    unwrapResponse(
      await invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {}),
    ),

  listReviews: async (request?: ListReviewsRequest): Promise<Result<ListReviewsResponse>> =>
    unwrapResponse(
      await invoke<ListReviewsRequest, Result<ListReviewsResponse>>('listReviews', request ?? {}),
    ),

  getReview: async (request: GetReviewRequest): Promise<Result<GetReviewResponse>> =>
    unwrapResponse(await invoke<GetReviewRequest, Result<GetReviewResponse>>('getReview', request)),

  saveDraftReview: async (
    request: SaveDraftReviewRequest,
  ): Promise<Result<SaveDraftReviewResponse>> =>
    unwrapResponse(
      await invoke<SaveDraftReviewRequest, Result<SaveDraftReviewResponse>>(
        'saveDraftReview',
        request,
      ),
    ),

  listTeams: async (): Promise<Result<ListTeamsResponse>> =>
    unwrapResponse(await invoke<Record<string, never>, Result<ListTeamsResponse>>('listTeams', {})),

  listCompetencies: async (): Promise<Result<ListCompetenciesResponse>> =>
    unwrapResponse(
      await invoke<Record<string, never>, Result<ListCompetenciesResponse>>('listCompetencies', {}),
    ),

  removePeer: async (request: RemovePeerRequest): Promise<Result<RemovePeerResponse>> =>
    unwrapResponse(
      await invoke<RemovePeerRequest, Result<RemovePeerResponse>>('removePeer', request),
    ),

  searchUsers: async (request: SearchUsersRequest): Promise<Result<SearchUsersResponse>> =>
    unwrapResponse(
      await invoke<SearchUsersRequest, Result<SearchUsersResponse>>('searchUsers', request),
    ),

  setManager: async (request: SetManagerRequest): Promise<Result<SetManagerResponse>> =>
    unwrapResponse(
      await invoke<SetManagerRequest, Result<SetManagerResponse>>('setManager', request),
    ),

  suggestQuestions: async (
    request: SuggestQuestionsRequest,
  ): Promise<Result<SuggestQuestionsResponse>> =>
    unwrapResponse(
      await invoke<SuggestQuestionsRequest, Result<SuggestQuestionsResponse>>(
        'suggestQuestions',
        request,
      ),
    ),
};
