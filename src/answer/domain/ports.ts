import type { Clock } from '../../shared/domain/clock';
import type {
  Answer,
  Assignment,
  AssignmentStatus,
  ClosedReviewNoticeView,
  IsoDateTime,
  Question,
  Review,
} from '../../shared/types';

export interface AnswerRepository {
  listAnswers(assignmentId: string): Promise<readonly Answer[]>;
  /**
   * Answers per assignment that belong to one of `questionIds`, in one query. Assignments
   * without answers are absent from the map.
   */
  countAnswersByAssignmentIds(
    assignmentIds: readonly string[],
    questionIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>>;
  /**
   * Atomic upsert by `assignmentId` + `questionId`. An existing row keeps its `id`;
   * returns the persisted answer. Writes nothing and returns `null` when, at write time,
   * the assignment is no longer pending or its review is no longer Open.
   */
  saveAnswer(answer: Answer): Promise<Answer | null>;
}

/** Assignments as seen by their reviewer. Removed assignments are never returned. */
export interface ReviewerAssignmentRepository {
  findAssignment(id: string): Promise<Assignment | null>;
  listByReviewer(reviewerId: string): Promise<readonly Assignment[]>;
  updateStatus(assignmentId: string, status: AssignmentStatus): Promise<void>;
}

/** Cross-entity read of the Review being answered. */
export interface AssessmentReviewReader {
  getReview(id: string): Promise<Review | null>;
  listQuestions(reviewId: string): Promise<readonly Question[]>;
}

/** Cross-entity read of participant names. Keys are accountIds and stay in the backend. */
export interface ParticipantNameReader {
  listDisplayNames(reviewId: string): Promise<ReadonlyMap<string, string>>;
}

export interface IdProvider {
  newId(): string;
}

export type { Clock };

/** What the current user still owes, and which closed-review notices they have dismissed. */
export interface PendingWorkRepository {
  /** Tasks not yet submitted, in Open reviews only. One query. */
  countPending(reviewerId: string): Promise<number>;
  /** Closed reviews with tasks left unsubmitted whose notice was not dismissed yet. */
  listUndismissedClosedReviews(reviewerId: string): Promise<readonly ClosedReviewNoticeView[]>;
  dismissClosedReview(reviewerId: string, reviewId: string, seenAt: IsoDateTime): Promise<void>;
}
