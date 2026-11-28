import type {
  Answer,
  AssessmentFormView,
  AssignmentStatus,
  CurrentUserView,
  IsoDateTime,
  MyAssignmentsView,
  Rating,
  ReviewDetailView,
  ReviewStatus,
  ReviewSummaryView,
  TeamView,
} from './domain';

export interface HealthRequest {
  readonly ping?: string;
}

export interface HealthResponse {
  readonly status: 'ok';
  readonly pong?: string;
}

export type EmptyRequest = Record<string, never>;

export type GetCurrentUserResponse = CurrentUserView;

export interface SetHrGroupRequest {
  /** Exact name of the Jira group that identifies HR admins. */
  readonly group: string;
}

export interface AppConfigResponse {
  readonly hrGroup: string;
}

/** Editable question draft. Blank rows from the template are ignored by the backend. */
export interface ReviewQuestionInput {
  readonly id?: string;
  readonly title: string;
  readonly helpText?: string;
  readonly competency: string;
}

/** The UI never sends status, createdBy or timestamps: the backend owns them. */
export interface SaveDraftReviewRequest {
  readonly id?: string;
  readonly name: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly windowOpens: IsoDateTime;
  readonly windowCloses: IsoDateTime;
  readonly teamIds: readonly string[];
  readonly questions: readonly ReviewQuestionInput[];
}

export interface ListReviewsRequest {
  readonly status?: ReviewStatus;
}

export type ListReviewsResponse = readonly ReviewSummaryView[];

export interface GetReviewRequest {
  readonly id: string;
}

export type GetReviewResponse = ReviewDetailView | null;

export type ListTeamsResponse = readonly TeamView[];

export interface RemovePeerRequest {
  /** Opaque assignment id from the People table; never an accountId. */
  readonly assignmentId: string;
}

export type RemovePeerResponse = ReviewDetailView;

export type SaveDraftReviewResponse = ReviewDetailView;

export interface LaunchReviewRequest {
  readonly reviewId: string;
}

export type LaunchReviewResponse = ReviewDetailView;

export interface GetMyAssignmentsRequest {
  readonly reviewId?: string;
}

export type GetMyAssignmentsResponse = MyAssignmentsView;

export interface GetAssessmentRequest {
  readonly assignmentId: string;
}

export type GetAssessmentResponse = AssessmentFormView;

/** Evidence is added to this request in block 2. */
export interface SaveAnswerRequest {
  readonly assignmentId: string;
  readonly questionId: string;
  readonly rating: Rating;
  readonly comment?: string;
}

export type SaveAnswerResponse = Answer;

export interface SubmitAssignmentRequest {
  readonly assignmentId: string;
}

/** Not the full `Assignment`: reviewer and reviewee accountIds stay in the backend. */
export interface SubmitAssignmentResponse {
  readonly assignmentId: string;
  readonly status: Extract<AssignmentStatus, 'SUBMITTED'>;
}
