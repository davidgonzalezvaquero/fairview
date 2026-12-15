import { invoke } from './prefetchedInvoke';
import type {
  DismissClosedNoticeRequest,
  DismissClosedNoticeResponse,
  GetAssessmentRequest,
  GetAssessmentResponse,
  GetMyAssignmentsRequest,
  GetMyAssignmentsResponse,
  Result,
  SaveAnswerRequest,
  SaveAnswerResponse,
  SubmitAssignmentRequest,
  SubmitAssignmentResponse,
} from '@shared/types';
import type { AssessmentApi } from '../ports/AssessmentApi';
import { notifyPendingChanged } from './notifyPendingChanged';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeAssessmentApi: AssessmentApi = {
  getMyAssignments: async (
    request?: GetMyAssignmentsRequest,
  ): Promise<Result<GetMyAssignmentsResponse>> =>
    unwrapResponse(
      await invoke<GetMyAssignmentsRequest, Result<GetMyAssignmentsResponse>>(
        'getMyAssignments',
        request ?? {},
      ),
    ),

  dismissClosedNotice: async (
    request: DismissClosedNoticeRequest,
  ): Promise<Result<DismissClosedNoticeResponse>> =>
    unwrapResponse(
      await invoke<DismissClosedNoticeRequest, Result<DismissClosedNoticeResponse>>(
        'dismissClosedNotice',
        request,
      ),
    ),

  getAssessment: async (request: GetAssessmentRequest): Promise<Result<GetAssessmentResponse>> =>
    unwrapResponse(
      await invoke<GetAssessmentRequest, Result<GetAssessmentResponse>>('getAssessment', request),
    ),

  saveAnswer: async (request: SaveAnswerRequest): Promise<Result<SaveAnswerResponse>> =>
    unwrapResponse(
      await invoke<SaveAnswerRequest, Result<SaveAnswerResponse>>('saveAnswer', request),
    ),

  submitAssignment: async (
    request: SubmitAssignmentRequest,
  ): Promise<Result<SubmitAssignmentResponse>> =>
    notifyPendingChanged(
      unwrapResponse(
        await invoke<SubmitAssignmentRequest, Result<SubmitAssignmentResponse>>(
          'submitAssignment',
          request,
        ),
      ),
    ),
};
