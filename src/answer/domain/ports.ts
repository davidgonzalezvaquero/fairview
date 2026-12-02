import type {
  Answer,
  Assignment,
  AssignmentStatus,
  IsoDateTime,
  Question,
  Review,
} from '../../shared/types';

export interface AnswerRepository {
  listAnswers(assignmentId: string): Promise<readonly Answer[]>;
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

export interface Clock {
  now(): IsoDateTime;
}
