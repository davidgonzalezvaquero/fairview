import type { Clock } from '../../shared/domain/clock';
import type {
  IsoDateTime,
  Question,
  Review,
  ReviewDetailView,
  ReviewQuestionInput,
  ReviewStatus,
  ReviewSummaryView,
} from '../../shared/types';
import type { ReviewParticipantView } from './entities';

/** D-07: which sample reviews a reader may see. Every reader decides; there is no default. */
export type SampleScope =
  | { readonly kind: 'NONE' } // real reviews only
  | { readonly kind: 'ALL' } // real and sample
  | { readonly kind: 'OWNED_BY'; readonly accountId: string }; // real + samples loaded by that person

export interface ListReviewsQuery {
  readonly status?: ReviewStatus;
  readonly samples: SampleScope;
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
  listReviews(query: ListReviewsQuery): Promise<readonly Review[]>;
  getReview(id: string): Promise<Review | null>;
  saveDraft(review: Review, questions: readonly Question[]): Promise<Review>;
  listQuestions(reviewId: string): Promise<readonly Question[]>;
}

/** Persisted counts of one review: participants and active assignments by type. */
export interface ReviewCounts {
  readonly peopleCount: number;
  readonly submittedSelf: number;
  readonly expectedSelf: number;
  readonly submittedPeers: number;
  readonly expectedPeers: number;
}

/**
 * Reads the counts of many reviews with a fixed number of queries, whatever their number.
 * Forge SQL rejects an invocation that opens too many queries at once
 * (`CONNECTION_QUEUE_LIMIT_REACHED`): see docs/ARCHITECTURE.md, "Queries per invocation".
 */
export interface ReviewCountsRepository {
  /** A review with no participants or assignments gets all counts at zero. */
  countByReview(reviewIds: readonly string[]): Promise<ReadonlyMap<string, ReviewCounts>>;
}

export interface ReviewPeopleRepository {
  listPeople(reviewId: string): Promise<readonly ReviewParticipantView[]>;
  getPeerReviewId(assignmentId: string): Promise<string | null>;
  removePeer(assignmentId: string): Promise<void>;
}

/** Competencies already written in any question, for the wizard suggestions (D-09). */
export interface CompetencyRepository {
  /** One query. Names as stored; the caller deduplicates. */
  listUsedCompetencies(): Promise<readonly string[]>;
}

export interface IdProvider {
  newId(): string;
}

export interface ReviewSummaryBuilder {
  /** One batch for the whole list: never one round of queries per review. */
  buildSummaries(reviews: readonly Review[]): Promise<readonly ReviewSummaryView[]>;
  buildDetail(review: Review): Promise<ReviewDetailView>;
}

/** Launch is the only Draft -> Open transition; there is no way back. */
export interface ReviewLaunchRepository {
  getReview(id: string): Promise<Review | null>;
  /** Sets OPEN and `launchedAt` only if still DRAFT. Returns false when nothing changed. */
  markLaunched(reviewId: string, launchedAt: IsoDateTime): Promise<boolean>;
}

/** Deleting is only possible while the review is a Draft. */
export interface ReviewDeleteRepository {
  getReview(id: string): Promise<Review | null>;
  /**
   * Removes the review and everything that hangs from it, only while it is still DRAFT.
   * Returns false when nothing was deleted (it stopped being Draft or no longer exists).
   */
  deleteDraft(reviewId: string): Promise<boolean>;
}

export type { Clock };
