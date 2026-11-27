/** Internal representation of the three roles described in the functional definition. */
export type AppRole = 'HR_ADMIN' | 'MANAGER' | 'PARTICIPANT';

export type ReviewStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type AssignmentType = 'SELF' | 'PEER';
export type PeerLabel = 'A' | 'B' | 'C';
export type AssignmentStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED';
export type EvidenceType = 'JIRA' | 'CONFLUENCE' | 'BITBUCKET' | 'GOAL' | 'LINK';
export type Rating = 1 | 2 | 3 | 4 | 5;

/** ISO-8601 date/time string. All range comparisons happen in the backend. */
export type IsoDateTime = string;

export interface CurrentUser {
  readonly accountId: string;
  readonly roles: readonly AppRole[];
}

/** Navigation keys derived in the backend from the current user's roles. */
export type MenuKey = 'insights' | 'reviews' | 'myReviews';

/** View model returned by `getCurrentUser`. The UI never computes roles or menu items. */
export interface CurrentUserView extends CurrentUser {
  readonly menu: readonly MenuKey[];
}

/** Authoritative Jira identity, read from the product API inside a resolver. */
export interface JiraIdentity {
  readonly accountId: string;
  readonly groups: readonly string[];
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
  readonly url: string;
  readonly suggestedByRovo: boolean;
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
 * Peer reviewers are identified only by a stable opaque assignment id and a
 * display name. No `accountId` of a peer reviewer ever reaches the UI (D-03).
 */
export interface ReviewPeerView {
  readonly assignmentId: string;
  readonly displayName: string;
}

export interface ReviewPersonView {
  readonly displayName: string;
  readonly managerName?: string;
  readonly peers: readonly ReviewPeerView[];
}

export interface ReviewSummaryView extends Review {
  readonly peopleCount: number;
  readonly completion: ReviewCompletionView;
}

export interface ReviewDetailView extends Review {
  readonly questions: readonly Question[];
  readonly people: readonly ReviewPersonView[];
  readonly completion: ReviewCompletionView;
}
