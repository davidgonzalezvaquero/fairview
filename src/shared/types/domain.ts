/** Internal representation of the three roles described in the functional definition. */
export type AppRole = 'HR_ADMIN' | 'JIRA_ADMIN' | 'MANAGER' | 'PARTICIPANT';

export type ReviewStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type AssignmentType = 'SELF' | 'PEER';
export type PeerLabel = 'A' | 'B' | 'C';
export type AssignmentStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED';
export type EvidenceType = 'JIRA' | 'CONFLUENCE' | 'BITBUCKET' | 'GOAL' | 'LOOM' | 'LINK';
/** Types that come from a searchable source. `LINK` is only pasted by hand. */
export type SourcedEvidenceType = Exclude<EvidenceType, 'LINK'>;
export type Rating = 1 | 2 | 3 | 4 | 5;

/** ISO-8601 date/time string. All range comparisons happen in the backend. */
export type IsoDateTime = string;

export interface CurrentUser {
  readonly accountId: string;
  readonly roles: readonly AppRole[];
}

/** Navigation keys derived in the backend from the current user's roles. */
export type MenuKey = 'pendingReviews' | 'myResults' | 'insights' | 'reviews' | 'settings';

/** View model returned by `getCurrentUser`. The UI never computes roles or menu items. */
export interface CurrentUserView extends CurrentUser {
  readonly menu: readonly MenuKey[];
  /** Tasks the user still has to submit in Open reviews. Absent means none. */
  readonly pendingCount?: number;
}

/** Authoritative Jira identity, read from the product API inside a resolver. */
export interface JiraIdentity {
  readonly accountId: string;
  readonly groups: readonly string[];
  /** Holds the Jira `ADMINISTER` global permission. Absent means no. */
  readonly isJiraAdmin?: boolean;
}

export interface Review {
  readonly id: string;
  readonly name: string;
  readonly status: ReviewStatus;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly windowOpens: IsoDateTime;
  readonly windowCloses: IsoDateTime;
  readonly teamIds: readonly string[];
  readonly createdBy: string;
  readonly launchedAt?: IsoDateTime;
  readonly closedAt?: IsoDateTime;
  /** D-07: loaded as sample data. Absent means a real review. */
  readonly isSample?: boolean;
}

export interface Question {
  readonly id: string;
  readonly reviewId: string;
  /** Mirrors `order` in the data model; stored as `order_index` in SQL because ORDER is reserved. */
  readonly order: number;
  readonly title: string;
  readonly helpText?: string;
  readonly competency: string;
  readonly scaleMin: Rating;
  readonly scaleMax: Rating;
}

export interface Participant {
  readonly reviewId: string;
  readonly accountId: string;
  readonly teamId: string;
  /** Unresolved when the Teamwork Graph reports-to path is unavailable (D-04). */
  readonly managerAccountId?: string;
}

export interface Assignment {
  readonly id: string;
  readonly reviewId: string;
  readonly revieweeId: string;
  readonly reviewerId: string;
  readonly type: AssignmentType;
  readonly peerLabel?: PeerLabel;
  readonly collaborationScore?: number;
  readonly reason?: string;
  readonly status: AssignmentStatus;
  readonly removedAt?: IsoDateTime;
}

export interface Answer {
  readonly id: string;
  readonly assignmentId: string;
  readonly questionId: string;
  readonly rating: Rating;
  readonly comment?: string;
  readonly updatedAt: IsoDateTime;
}

export interface Evidence {
  readonly id: string;
  readonly answerId: string;
  readonly type: EvidenceType;
  readonly externalId?: string;
  readonly title: string;
  /** Required, http(s) only; opened in a new tab. */
  readonly url: string;
  /** True when the item was ticked in the `Suggested by Rovo` panel. */
  readonly suggestedByRovo: boolean;
}

/** Saved evidence as sent to the UI: no `answerId`, so it cannot be traced to an author (D-03). */
export type EvidenceView = Omit<Evidence, 'answerId'>;

/** A verified item that is not saved yet. It never names who wrote or attached it. */
export interface EvidenceCandidateView {
  readonly type: EvidenceType;
  readonly externalId?: string;
  readonly title: string;
  readonly url: string;
  /**
   * Secondary line of the wireframe card. TODO(D-08): its composition is not defined,
   * so it stays absent. See docs/DECISIONS.md.
   */
  readonly detail?: string;
}

export interface EvidenceSuggestionView extends EvidenceCandidateView {
  readonly type: SourcedEvidenceType;
}

export interface PersonSummary {
  readonly reviewId: string;
  readonly accountId: string;
  readonly strengths: string;
  readonly whereToGrow: string;
  readonly context: string;
  readonly generatedAt: IsoDateTime;
}

/** Jira Team from the Teamwork Graph, with the member count shown in the People step. */
export interface TeamView {
  readonly id: string;
  readonly name: string;
  readonly memberCount: number;
  /** The team picture shown by Atlassian, when it has one. */
  readonly avatarUrl?: string;
  /** The team description from Atlassian, when it has one. */
  readonly description?: string;
}

/** Completion is always calculated in the backend. Draft reviews show no percentage. */
export interface ReviewCompletionView {
  readonly submitted: number;
  readonly expected: number;
  readonly submittedSelf: number;
  readonly expectedSelf: number;
  readonly submittedPeers: number;
  readonly expectedPeers: number;
  readonly percentage: number | null;
}

/**
 * Assigned peer as HR sees it while the review is Draft (D-12): the reviewer's
 * real name, never an `accountId` and never a `Peer A/B/C` label (D-03).
 */
export interface ReviewPeerView {
  readonly assignmentId: string;
  readonly displayName: string;
  /** Readable assignment reason. */
  readonly reason?: string;
}

export interface ReviewPersonView {
  readonly displayName: string;
  /** Only in Draft. Same value as `PersonKeyProvider.keyFor(reviewId, accountId)`; never an accountId. */
  readonly personKey?: string;
  readonly managerName?: string;
  /** Sorted by name. Always empty once the review leaves Draft (D-12). */
  readonly peers: readonly ReviewPeerView[];
  /** Present only when the review is not Draft. Calculated in the backend. */
  readonly peerReviews?: { readonly submitted: number; readonly expected: number };
  /** `Self-review` column. Present only when the review is not Draft. Optional until FV-5 is wired. */
  readonly selfReviewSubmitted?: boolean;
  /** Photo of the person from the Jira instance. Absent when Jira returns none. */
  readonly avatarUrl?: string;
  /** Active peers assigned, whatever their status. Calculated in the backend; block 05. */
  readonly peerCount: number;
  /** Fewer than 3 peers: peer results stay hidden. Calculated in the backend; block 05. */
  readonly hasFewPeers: boolean;
  /** Self-review state. Present only when the review is not Draft; block 05. */
  readonly selfReviewStatus?: AssignmentStatus;
  /** Self-review submitted and every peer review submitted with at least 3 peers. Not in Draft. */
  readonly isComplete?: boolean;
}

/** One line above the People table: `6 users · 17 peer reviews`. Calculated in the backend. */
export interface ReviewPeopleSummaryView {
  readonly users: number;
  readonly peerReviews: number;
}

/** A review as the UI sees it: `createdBy` is an accountId and stays in the backend. */
export type ReviewBaseView = Omit<Review, 'createdBy'> & {
  /** Draft launched before `windowOpens` (UTC day). Calculated in the backend; block 04. */
  readonly launchesEarly?: boolean;
  /** Open review closed on or before `windowCloses` (UTC day). Calculated in the backend; block 04. */
  readonly closesEarly?: boolean;
};

export interface ReviewSummaryView extends ReviewBaseView {
  readonly peopleCount: number;
  readonly completion: ReviewCompletionView;
}

export interface ReviewDetailView extends ReviewBaseView {
  readonly questions: readonly Question[];
  readonly people: readonly ReviewPersonView[];
  readonly peopleSummary: ReviewPeopleSummaryView;
  readonly completion: ReviewCompletionView;
}

/**
 * A candidate for manager of a person (D-04). Not a peer author (D-03): the same id Jira
 * already shows to the HR admin in the user picker. Used only by `searchUsers`.
 */
export interface UserCandidateView {
  readonly accountId: string;
  readonly displayName: string;
}

export type TeamReviewStatus = Exclude<ReviewStatus, 'DRAFT'>;

/** A launched review where the viewer manages someone. */
export interface TeamReviewView {
  readonly id: string;
  readonly name: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly status: TeamReviewStatus;
}

/** Submitted assignments never reach My reviews. `NOT_STARTED` = no saved answers. */
export type PendingAssignmentStatus = Exclude<AssignmentStatus, 'SUBMITTED'>;

/** One pending task of the current user. Carries no accountId (D-03). */
export interface MyAssignmentTaskView {
  readonly assignmentId: string;
  readonly type: AssignmentType;
  readonly revieweeName: string;
  readonly status: PendingAssignmentStatus;
  readonly answeredCount: number;
  readonly questionCount: number;
}

/** One card per Open review with pending tasks. The self-review comes first. */
export interface MyReviewCardView {
  readonly reviewId: string;
  readonly reviewName: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly windowCloses: IsoDateTime;
  /** D-07: example review. Absent means a real review. */
  readonly isSample?: boolean;
  readonly pendingCount: number;
  readonly tasks: readonly MyAssignmentTaskView[];
}

/** A review that closed while the user still had evaluations to submit. No evaluation data. */
export interface ClosedReviewNoticeView {
  readonly reviewId: string;
  readonly reviewName: string;
}

export interface MyAssignmentsView {
  readonly reviews: readonly MyReviewCardView[];
  /** Closed reviews the user has not been told about yet. Only filled when listing all reviews. */
  readonly closedNotices?: readonly ClosedReviewNoticeView[];
}

export type AssessmentQuestionView = Pick<
  Question,
  'id' | 'order' | 'title' | 'helpText' | 'competency' | 'scaleMin' | 'scaleMax'
>;

export type AssessmentAnswerView = Pick<Answer, 'questionId' | 'rating' | 'comment'> & {
  /** Saved evidence of this answer. Optional only until block 2 is wired; always filled then. */
  readonly evidence?: readonly EvidenceView[];
};

/** The reviewer's own form. Carries no accountId of reviewer or reviewee (D-03). */
export interface AssessmentFormView {
  readonly assignmentId: string;
  readonly reviewId: string;
  /** Shown as the role label `Self` or `Peer`. */
  readonly type: AssignmentType;
  readonly reviewName: string;
  readonly revieweeName: string;
  /** Name used in `Anonymous to X`. Present only for `PEER`. */
  readonly anonymousToName?: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  /** The review's `windowCloses`. */
  readonly deadline: IsoDateTime;
  /** Sorted by `order`. */
  readonly questions: readonly AssessmentQuestionView[];
  readonly answers: readonly AssessmentAnswerView[];
  /**
   * Ratings that need at least one evidence, decided by the backend: `[1, 5]` for `PEER`,
   * empty for `SELF`. Optional only until block 2 is wired.
   */
  readonly evidenceRequiredRatings?: readonly Rating[];
  /** How many links not yet saved one `saveAnswer` call accepts. */
  readonly maxNewEvidencePerSave?: number;
  /** Zero-based index of the first unanswered question; the last one if all are answered. */
  readonly resumeIndex: number;
}
