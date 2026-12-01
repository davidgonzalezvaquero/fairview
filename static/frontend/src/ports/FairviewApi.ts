import type {
  CurrentUserView,
  GetReviewRequest,
  GetReviewResponse,
  HealthRequest,
  HealthResponse,
  ListReviewsRequest,
  ListReviewsResponse,
  ListTeamsResponse,
  RemovePeerRequest,
  RemovePeerResponse,
  Result,
  SaveDraftReviewRequest,
  SaveDraftReviewResponse,
} from '@shared/types';

/** Frontend port. Implementations live in `adapters`, never in components. */
export interface FairviewApi {
  health(request?: HealthRequest): Promise<Result<HealthResponse>>;
  getCurrentUser(): Promise<Result<CurrentUserView>>;
  listReviews(request?: ListReviewsRequest): Promise<Result<ListReviewsResponse>>;
  getReview(request: GetReviewRequest): Promise<Result<GetReviewResponse>>;
  saveDraftReview(request: SaveDraftReviewRequest): Promise<Result<SaveDraftReviewResponse>>;
  listTeams(): Promise<Result<ListTeamsResponse>>;
  removePeer(request: RemovePeerRequest): Promise<Result<RemovePeerResponse>>;
}
