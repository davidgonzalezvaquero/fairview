import { invoke } from '@forge/bridge';
import type {
  AppConfigResponse,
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
  SetHrGroupRequest,
} from '@shared/types';
import type { FairviewApi } from '../ports/FairviewApi';

/** @forge/bridge may wrap the resolver result in `{ body, metadata }`. */
const unwrapResponse = <T>(response: T | { body: T }): T => {
  if (response && typeof response === 'object' && 'body' in response) {
    return (response as { body: T }).body;
  }
  return response;
};

export const forgeBridgeFairviewApi: FairviewApi = {
  health: async (request?: HealthRequest): Promise<Result<HealthResponse>> =>
    unwrapResponse(await invoke<HealthRequest, Result<HealthResponse>>('health', request ?? {})),

  getCurrentUser: async (): Promise<Result<CurrentUserView>> =>
    unwrapResponse(await invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {})),

  setHrGroup: async (request: SetHrGroupRequest): Promise<Result<AppConfigResponse>> =>
    unwrapResponse(
      await invoke<SetHrGroupRequest, Result<AppConfigResponse>>('setHrGroup', request),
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

  removePeer: async (request: RemovePeerRequest): Promise<Result<RemovePeerResponse>> =>
    unwrapResponse(
      await invoke<RemovePeerRequest, Result<RemovePeerResponse>>('removePeer', request),
    ),
};
