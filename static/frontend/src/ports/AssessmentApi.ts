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

/** Backend access for My reviews and the assessment form (FV-3). */
export interface AssessmentApi {
  getMyAssignments(request?: GetMyAssignmentsRequest): Promise<Result<GetMyAssignmentsResponse>>;
  dismissClosedNotice(
    request: DismissClosedNoticeRequest,
  ): Promise<Result<DismissClosedNoticeResponse>>;
  getAssessment(request: GetAssessmentRequest): Promise<Result<GetAssessmentResponse>>;
  saveAnswer(request: SaveAnswerRequest): Promise<Result<SaveAnswerResponse>>;
  submitAssignment(request: SubmitAssignmentRequest): Promise<Result<SubmitAssignmentResponse>>;
}
