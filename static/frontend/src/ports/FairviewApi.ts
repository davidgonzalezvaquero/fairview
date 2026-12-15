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

/** Frontend port. Implementations live in `adapters`, never in components. */
export interface FairviewApi {
  health(request?: HealthRequest): Promise<Result<HealthResponse>>;
  getCurrentUser(): Promise<Result<CurrentUserView>>;
  listReviews(request?: ListReviewsRequest): Promise<Result<ListReviewsResponse>>;
  getReview(request: GetReviewRequest): Promise<Result<GetReviewResponse>>;
  saveDraftReview(request: SaveDraftReviewRequest): Promise<Result<SaveDraftReviewResponse>>;
  listTeams(): Promise<Result<ListTeamsResponse>>;
  /** HR admin only. Competency suggestions for the review questions. */
  listCompetencies(): Promise<Result<ListCompetenciesResponse>>;
  removePeer(request: RemovePeerRequest): Promise<Result<RemovePeerResponse>>;
  /** HR admin only. The accountId of a manager candidate travels here and in `setManager`. */
  searchUsers(request: SearchUsersRequest): Promise<Result<SearchUsersResponse>>;
  setManager(request: SetManagerRequest): Promise<Result<SetManagerResponse>>;
  /** HR admin only (D-21). Rovo drafts question suggestions; nothing is stored. */
  suggestQuestions(request: SuggestQuestionsRequest): Promise<Result<SuggestQuestionsResponse>>;
}
