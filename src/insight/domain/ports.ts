import type { SummaryDraft, ThemeDraft } from '../../rovo/domain/entities';
import type {
  Evidence,
  IsoDateTime,
  Participant,
  PeerLabel,
  PersonSummary,
  Question,
  Result,
  Review,
} from '../../shared/types';
import type { SampleScope } from '../../review/domain/ports';
import type {
  CrossPeriodThemeView,
  InsightSentenceInput,
  InsightSentences,
  ProjectMembership,
  ReviewInsightData,
} from './entities';

export interface InsightReviewRepository {
  getReview(id: string): Promise<Review | null>;
  listQuestions(reviewId: string): Promise<readonly Question[]>;
  /** One query for every review (IN). A review without questions has an empty list. */
  listQuestionsByReviews(
    reviewIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly Question[]>>;
  /** Used by the scheduled trigger. */
  listReviewsByStatus(status: 'OPEN' | 'CLOSED', samples: SampleScope): Promise<readonly Review[]>;
  /** OPEN or CLOSED reviews with a participant whose manager is `accountId`. Never DRAFT. */
  listReviewsManagedBy(accountId: string): Promise<readonly Review[]>;
  /** Sets CLOSED and `closedAt` only if still OPEN. Returns false when nothing changed. */
  markClosed(reviewId: string, closedAt: IsoDateTime): Promise<boolean>;
}

/**
 * Participants only, so the comparison (FV-9) can apply scope and team filter to every
 * CLOSED review without loading its answers.
 */
export interface ParticipantListReader {
  listParticipants(reviewId: string): Promise<readonly Participant[]>;
  /** One query for every review (IN). A review without participants has an empty list. */
  listParticipantsByReviews(
    reviewIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly Participant[]>>;
}

export interface SubmissionPresenceReader {
  /** Review ids with at least one non-removed SUBMITTED assignment. One query for all ids. */
  listReviewIdsWithSubmissions(reviewIds: readonly string[]): Promise<ReadonlySet<string>>;
}

export interface InsightDataReader {
  /** Never loads evidence items: answers only say whether they have any (D-03). */
  loadReviewData(reviewId: string): Promise<ReviewInsightData>;
  /** Same as `loadReviewData` for several reviews: one query per table (IN), never one per review. */
  loadReviewsData(reviewIds: readonly string[]): Promise<ReadonlyMap<string, ReviewInsightData>>;
  /**
   * Evidence of the person's submitted self-review. The adapter finds the `SELF` assignment
   * itself, so it cannot be asked for the items of a peer answer.
   */
  listSelfEvidence(reviewId: string, revieweeId: string): Promise<readonly Evidence[]>;
  /**
   * How many evidence items the person's submitted peer reviews carry. A number only, never
   * items (D-03). Ask only for a person with 3 of 3.
   */
  countPeerEvidenceItems(reviewId: string, revieweeId: string): Promise<number>;
}

/** Queue event body. Carries no accountId. */
export interface SummaryJob {
  readonly reviewId: string;
  readonly personKey: string;
}

export interface SummaryJobQueue {
  /** One event per job; the adapter splits them into batches. */
  enqueue(jobs: readonly SummaryJob[]): Promise<void>;
}

/**
 * Names to redact, read as the app: the summary consumer has no user. Rejects unless every
 * requested accountId has a name, so the LLM is never called with incomplete redaction.
 * Not verified on the site yet (P0 of block3.md).
 */
export interface RedactionNameReader {
  listRedactionNames(accountIds: readonly string[]): Promise<readonly string[]>;
}

export interface PersonSummaryRepository {
  findSummary(reviewId: string, accountId: string): Promise<PersonSummary | null>;
  listSummarizedAccountIds(reviewId: string): Promise<readonly string[]>;
  /** Insert, ignoring an existing row: the first stored summary stays. */
  saveSummary(summary: PersonSummary): Promise<void>;
}

/** Deterministic opaque key of a reviewed person inside one review. Not an accountId. */
export interface PersonKeyProvider {
  keyFor(reviewId: string, accountId: string): string;
}

/** Team names visible to the current user. A team that is not visible has no entry. */
export interface TeamNameReader {
  listTeamNames(actorAccountId: string): Promise<ReadonlyMap<string, string>>;
}

export interface ProjectMembershipQuery {
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly participantIds: readonly string[];
}

/** Reads as the current user in resolvers and as the app in the summary consumer (D-13). */
export interface ProjectMembershipReader {
  listProjects(query: ProjectMembershipQuery): Promise<readonly ProjectMembership[]>;
}

export interface PeerComment {
  readonly label: PeerLabel;
  readonly competency: string;
  readonly text: string;
}

/** Material of one person's summary: no ratings, evidence, accountIds or assignment ids. */
export interface SummaryMaterial {
  readonly comments: readonly PeerComment[];
  /** Participant names to redact before anything reaches the LLM. Never sent. */
  readonly redactedNames: readonly string[];
  /** Project signals about this person, free of ratings and names. May be empty. */
  readonly contextNotes: readonly string[];
}

/** Implemented by `rovo/domain/services/summarizePerson.ts`; injected by the consumer. */
export type WritePersonSummary = (material: SummaryMaterial) => Promise<Result<SummaryDraft>>;

export interface ThemeComment {
  /** Opaque per-request reference such as `c1`. */
  readonly ref: string;
  readonly competency: string;
  readonly text: string;
}

export interface ThemeMaterial {
  readonly comments: readonly ThemeComment[];
  readonly redactedNames: readonly string[];
}

/** Implemented by `rovo/domain/services/detectThemes.ts`. Counting and scope stay in insight. */
export type DetectThemes = (material: ThemeMaterial) => Promise<Result<readonly ThemeDraft[]>>;

/** Themes of a closed review, found once over all its peer comments (D-16, revised 2026-12-02). */
export interface StoredReviewThemes {
  readonly drafts: readonly ThemeDraft[];
  /** Reviewed person of each ref the drafts point at. Never who wrote the comment (D-03). */
  readonly revieweeByRef: ReadonlyMap<string, string>;
}

export interface ReviewThemeRepository {
  findThemes(reviewId: string): Promise<StoredReviewThemes | null>;
  /** Insert, ignoring an existing row: the first stored themes stay. */
  saveThemes(reviewId: string, themes: StoredReviewThemes, generatedAt: IsoDateTime): Promise<void>;
}

/** The people whose comments were sent, per closed review. The adapter turns it into a hash. */
export interface CrossPeriodThemeKey {
  readonly reviews: readonly {
    readonly reviewId: string;
    readonly personIds: readonly string[];
  }[];
}

/** Comparison themes stored per key, so the same reviews and people never call the LLM twice. */
export interface CrossPeriodThemeRepository {
  findThemes(key: CrossPeriodThemeKey): Promise<readonly CrossPeriodThemeView[] | null>;
  /** Insert, ignoring an existing row: the first stored themes stay. */
  saveThemes(
    key: CrossPeriodThemeKey,
    themes: readonly CrossPeriodThemeView[],
    generatedAt: IsoDateTime,
  ): Promise<void>;
}

/** Written by the LLM from aggregated facts only. Never throws. Implemented in `rovo`. */
export interface InsightSentenceWriter {
  /** Prompt version: part of the cache key, so changing the prompt regenerates. */
  readonly version: number;
  write(input: InsightSentenceInput): Promise<Result<InsightSentences>>;
}

/** What the sentences are about: only the aggregated figures, never who or which review. */
export type InsightSentenceKey = InsightSentenceInput & { readonly version: number };

export interface InsightSentenceRepository {
  findSentences(key: InsightSentenceKey): Promise<InsightSentences | null>;
  /**
   * Insert, ignoring an existing row; then delete the rows generated before `keepAfter`.
   * The adapter hashes the key; nothing about the viewer is stored.
   */
  saveSentences(
    key: InsightSentenceKey,
    sentences: InsightSentences,
    generatedAt: IsoDateTime,
    keepAfter: IsoDateTime,
  ): Promise<void>;
}

export interface Clock {
  now(): IsoDateTime;
}
