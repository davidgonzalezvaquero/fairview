import type {
  AssignmentType,
  IsoDateTime,
  Question,
  Review,
  ReviewDetailView,
  ReviewQuestionInput,
  ReviewStatus,
  ReviewSummaryView,
} from '../../shared/types';
import type { AssignedPeerView, ReviewParticipantView } from './entities';

export interface ListReviewsQuery {
  readonly status?: ReviewStatus;
}

export interface SaveDraftReviewInput {
  readonly actorAccountId: string;
  readonly name: string;
  readonly periodFrom: string;
  readonly periodTo: string;
  readonly windowOpens: string;
  readonly windowCloses: string;
  readonly teamIds: readonly string[];
  readonly questions: readonly ReviewQuestionInput[];
  readonly id?: string;
}

/** Persistence contract for Review and its Questions. Implemented only by the SQL adapter. */
export interface ReviewRepository {
  listReviews(query?: ListReviewsQuery): Promise<readonly Review[]>;
  getReview(id: string): Promise<Review | null>;
  saveDraft(review: Review, questions: readonly Question[]): Promise<Review>;
  listQuestions(reviewId: string): Promise<readonly Question[]>;
}

export interface ReviewCompletionRepository {
  countSubmitted(reviewId: string): Promise<number>;
  countExpected(reviewId: string): Promise<number>;
  countSubmittedByType(reviewId: string, type: AssignmentType): Promise<number>;
  countExpectedByType(reviewId: string, type: AssignmentType): Promise<number>;
}

export interface ReviewPeopleRepository {
  /** Reads only persisted participants, so listing never depends on the team directory. */
  countPeople(reviewId: string): Promise<number>;
  listPeople(reviewId: string): Promise<readonly ReviewParticipantView[]>;
  listPeerAssignments(reviewId: string): Promise<readonly AssignedPeerView[]>;
  getPeerReviewId(assignmentId: string): Promise<string | null>;
  removePeer(assignmentId: string): Promise<void>;
}

export interface IdProvider {
  newId(): string;
}

export interface ReviewSummaryBuilder {
  buildSummary(review: Review): Promise<ReviewSummaryView>;
  buildDetail(review: Review): Promise<ReviewDetailView>;
}

/** Launch is the only Draft -> Open transition; there is no way back. */
export interface ReviewLaunchRepository {
  getReview(id: string): Promise<Review | null>;
  /** Sets OPEN and `launchedAt` only if still DRAFT. Returns false when nothing changed. */
  markLaunched(reviewId: string, launchedAt: IsoDateTime): Promise<boolean>;
}

export interface Clock {
  now(): IsoDateTime;
}
