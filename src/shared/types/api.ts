import type {
  Answer,
  AssessmentFormView,
  AssignmentStatus,
  CurrentUserView,
  EvidenceCandidateView,
  EvidenceSuggestionView,
  EvidenceView,
  IsoDateTime,
  MyAssignmentsView,
  Rating,
  ReviewDetailView,
  ReviewStatus,
  ReviewSummaryView,
  SourcedEvidenceType,
  TeamReviewView,
  TeamView,
  UserCandidateView,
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

/**
 * Who counts as HR admin (D-06): anyone who meets any checked option. `includeJiraAdmins` is the
 * fixed option "Jira administrators" (global permission `ADMINISTER`); `hrGroups` are Jira groups.
 */
export interface HrAccessSettings {
  readonly hrGroups: readonly string[];
  readonly includeJiraAdmins: boolean;
}

export interface SetHrGroupRequest {
  /** Exact names of the Jira groups whose members are HR admins. */
  readonly hrGroups: readonly string[];
  /** The fixed option "Jira administrators". */
  readonly includeJiraAdmins: boolean;
}

export type AppConfigResponse = HrAccessSettings;

/** Always present: with nothing stored it is `{ hrGroups: [], includeJiraAdmins: true }`. */
export type SettingsResponse = HrAccessSettings;

export interface SearchGroupsRequest {
  readonly query: string;
}

export interface SearchGroupsResponse {
  /** Jira group names. */
  readonly groups: readonly string[];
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

/**
 * Competencies to suggest in the wizard (D-09): the template ones first, in template order,
 * then any other already used in a question, alphabetically. Deduplicated by normalized key.
 */
export type ListCompetenciesResponse = readonly string[];

/** How many question suggestions HR can ask Rovo for (D-21). */
export type QuestionSuggestionCount = 5 | 8 | 10;

/**
 * HR admin only (D-21). Rovo drafts review questions from a free text; HR chooses and edits
 * them in the wizard. Nothing is stored. No people, teams or answers reach the LLM.
 */
export interface SuggestQuestionsRequest {
  /** What HR wants to measure. 1..1500 characters after trim. */
  readonly brief: string;
  /** Follow-up requests, oldest first ("more about on-call"). 0..5, each 1..300 characters. */
  readonly changes?: readonly string[];
  /** Titles HR already picked: Rovo must not repeat them. 0..30, each ≤ 500 characters. */
  readonly keep?: readonly string[];
  readonly count: QuestionSuggestionCount;
}

export interface QuestionSuggestion {
  /** ≤ 200 characters. */
  readonly title: string;
  /** ≤ 400 characters (the prompt asks for 200). */
  readonly helpText: string;
  /** ≤ 40 characters, collapsed with `@shared/competency`. */
  readonly competency: string;
  /** Computed by the backend against the existing competencies, never by the LLM. */
  readonly isNewCompetency: boolean;
}

export type SuggestQuestionsResponse = readonly QuestionSuggestion[];

export interface RemovePeerRequest {
  /** Opaque assignment id from the People table; never an accountId. */
  readonly assignmentId: string;
}

export type RemovePeerResponse = ReviewDetailView;

export type SaveDraftReviewResponse = ReviewDetailView;

export interface SearchUsersRequest {
  readonly query: string;
}

export interface SearchUsersResponse {
  readonly users: readonly UserCandidateView[];
}

export interface SetManagerRequest {
  readonly reviewId: string;
  /** Opaque key from `ReviewPersonView.personKey`; never an accountId. */
  readonly personKey: string;
  /** `null` removes the manager. */
  readonly managerAccountId: string | null;
}

export interface SetManagerResponse {
  readonly review: ReviewDetailView;
  /** True when the manager was one of the person's peers and the assignment was recalculated. */
  readonly recalculated: boolean;
}

export type ListTeamReviewsRequest = EmptyRequest;

export type ListTeamReviewsResponse = readonly TeamReviewView[];

export interface LaunchReviewRequest {
  readonly reviewId: string;
}

export type LaunchReviewResponse = ReviewDetailView;

/** HR admin only, and only while the review is in Draft. */
export interface DeleteReviewRequest {
  readonly reviewId: string;
}

export interface DeleteReviewResponse {
  readonly reviewId: string;
}

export interface GetMyAssignmentsRequest {
  readonly reviewId?: string;
}

export type GetMyAssignmentsResponse = MyAssignmentsView;

export interface DismissClosedNoticeRequest {
  readonly reviewId: string;
}

export interface DismissClosedNoticeResponse {
  readonly reviewId: string;
}

export interface GetAssessmentRequest {
  readonly assignmentId: string;
}

export type GetAssessmentResponse = AssessmentFormView;

/**
 * Evidence as the client sends it. Type, title and external id are resolved by the
 * backend from the URL; client-provided metadata is never trusted.
 */
export interface EvidenceInput {
  readonly url: string;
  readonly suggestedByRovo: boolean;
}

export interface SaveAnswerRequest {
  readonly assignmentId: string;
  readonly questionId: string;
  readonly rating: Rating;
  readonly comment?: string;
  /** Full replacement of the answer's evidence. Absent = keep what is saved; `[]` = remove all. */
  readonly evidence?: readonly EvidenceInput[];
}

export type SaveAnswerResponse = Answer & {
  /** Saved evidence after the write. Optional only until block 2 is wired. */
  readonly evidence?: readonly EvidenceView[];
  /** Links saved under another URL (the source's canonical one). `requested` is as sent. */
  readonly renamedEvidenceUrls?: readonly { readonly requested: string; readonly saved: string }[];
};

export interface SuggestEvidenceRequest {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
}

/** Items in display order. No scores, no authors, no person ordering. */
/** Items of the reviewee's work per type, ignoring any type filter. Computed in the backend. */
export type EvidenceCounts = Readonly<Partial<Record<SourcedEvidenceType, number>>>;

export interface SuggestEvidenceResponse {
  readonly items: readonly EvidenceSuggestionView[];
  /** Items of the whole collection (all types). */
  readonly total: number;
  readonly counts: EvidenceCounts;
  /** False when the LLM did not choose `items`: they must not be labelled as Rovo's. */
  readonly selectedByRovo: boolean;
}

/** Lexical search over the reviewee's work in the period; no LLM. */
export interface SearchEvidenceRequest {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
  readonly text: string;
  readonly types?: readonly SourcedEvidenceType[];
  readonly offset?: number;
}

export interface SearchEvidenceResponse {
  readonly items: readonly EvidenceSuggestionView[];
  /** Matches after the type filter. */
  readonly total: number;
  /** Matches per type, ignoring the type filter. */
  readonly counts: EvidenceCounts;
}

/** `+ Add evidence by link`: checks a pasted URL before it is added to the answer. */
export interface VerifyEvidenceLinkRequest {
  readonly assignmentId: string;
  readonly url: string;
}

export type VerifyEvidenceLinkResponse = EvidenceCandidateView;

export interface SubmitAssignmentRequest {
  readonly assignmentId: string;
}

/** Not the full `Assignment`: reviewer and reviewee accountIds stay in the backend. */
export interface SubmitAssignmentResponse {
  readonly assignmentId: string;
  readonly status: Extract<AssignmentStatus, 'SUBMITTED'>;
}

/**
 * Event the app (Frame) emits through `@forge/bridge` `events` after submitting, launching or
 * closing, so the native menu asks the backend again for the Pending reviews number.
 */
export type PendingChangedEvent = 'fairview:pending-changed';
