/**
 * FV-5 / FV-6b views. Frozen before W10 (.claude/plans/contracts/block3.md).
 *
 * D-03 / D-12: no DTO here carries an accountId, `assignmentId`, `answerId`, reviewer or
 * any other author identifier. Peer answers are `Peer A/B/C` only, and appear only when
 * the person has 3 of 3 submitted peer reviews. Every number is calculated in the backend.
 *
 * `null` = there is no value (painted as a dash). Absent = hidden, not allowed or not
 * available yet.
 */
import type {
  EvidenceView,
  IsoDateTime,
  PeerLabel,
  Rating,
  ReviewDetailView,
  ReviewStatus,
} from './domain';

export type InsightReviewStatus = Extract<ReviewStatus, 'OPEN' | 'CLOSED'>;

export interface InsightsFilter {
  readonly teamId?: string;
  /** Jira project key (D-13). */
  readonly projectKey?: string;
}

export interface FilterOptionView {
  readonly id: string;
  readonly name: string;
}

export interface CompletionKpiView {
  /** Submitted / expected, self and peer assignments. Null when nothing is expected. */
  readonly percentage: number | null;
  readonly submitted: number;
  readonly expected: number;
}

/** Peer answers of the people with visible peer data (D-15). */
export interface EvidenceKpiView {
  readonly percentage: number | null;
  /** Same percentage restricted to ratings 1 and 5. */
  readonly extremePercentage: number | null;
}

export type GapDirection = 'SELF_HIGHER' | 'PEERS_HIGHER' | 'EQUAL';

/** Mean of the per-person gaps (self minus peers), one decimal (D-15). */
export interface GapKpiView {
  readonly value: number | null;
  readonly direction: GapDirection | null;
  /** Reading with the number, e.g. `Peers rate 1.2 points lower than self-reviews`. Null if `value` is. */
  readonly reading: string | null;
}

export interface PeerSubmissionKpiView {
  readonly submitted: number;
  readonly expected: number;
  readonly notSubmitted: number;
}

export interface InsightKpisView {
  readonly completion: CompletionKpiView;
  /** Absent when fewer than 3 people contribute visible peer data. */
  readonly ratingsWithEvidence?: EvidenceKpiView;
  /** Absent when fewer than 3 people contribute visible peer data. */
  readonly selfPeersGap?: GapKpiView;
  readonly peerReviewsSubmitted: PeerSubmissionKpiView;
}

/** One row of `Ratings by person`. */
export interface PersonRatingRowView {
  /** Opaque key of the reviewed person inside this review. Not an accountId. */
  readonly personKey: string;
  readonly displayName: string;
  readonly teamName?: string;
  /** Null until the self-review is submitted. */
  readonly selfAverage: number | null;
  /** True without 3 of 3 submitted peer reviews: the three peer fields below are null. */
  readonly peersHidden: boolean;
  readonly peersAverage: number | null;
  readonly gap: number | null;
  readonly evidencePercentage: number | null;
}

export interface RatingDistributionView {
  /** People with visible peer data. Never fewer than 3. */
  readonly peopleCount: number;
  /** Always the five ratings: people by rounded average peer rating. */
  readonly buckets: readonly { readonly rating: Rating; readonly count: number }[];
}

/** Below 3.0, below 3.5, below 4.0 and the rest (D-15). */
export type HeatBand = 'LOW' | 'FAIR' | 'GOOD' | 'HIGH';

export interface HeatCellView {
  readonly value: number;
  readonly band: HeatBand;
}

/** Delta of a cell against the review average of the same competency (block 06). */
export type RelativeHeatBand = 'CLEARLY_LOWER' | 'SLIGHTLY_LOWER' | 'SIMILAR_OR_HIGHER';

export interface RelativeHeatCellView {
  /** Mean of the group (project or team), one decimal. */
  readonly value: number;
  /** value minus the review (or period) mean of the same column, one decimal. */
  readonly delta: number;
  readonly band: RelativeHeatBand;
}

export interface HiddenPeopleView {
  /** Selected users whose peer data is hidden (peersHidden). Always >= 1 when present. */
  readonly count: number;
  /** `1 user hidden: fewer than 3 peer answers` / `N users hidden: fewer than 3 peer answers`. */
  readonly text: string;
}

export interface CompetencyPairView {
  readonly questionId: string;
  /** Current question title, same as HeatmapColumnView.title. */
  readonly title: string;
  /** Mean of submitted self answers of the selection. Null if none. */
  readonly selfAverage: number | null;
  /** Null when fewer than 3 selected users have visible peer data. */
  readonly peersAverage: number | null;
}

export type ContextSignalKind = 'POSSIBLE_CONTEXT_ISSUE' | 'LOW_EVIDENCE' | 'NONE';

/** Calculated in the backend with a fixed rule (D-13); the LLM never decides it. */
export interface ContextSignalView {
  readonly kind: ContextSignalKind;
  /** `LOW_EVIDENCE` only. */
  readonly evidencePercentage?: number;
}

export interface ProjectRowView {
  readonly projectKey: string;
  readonly projectName: string;
  readonly peopleCount: number;
  /** Null when fewer than 3 people of the project have visible peer data. */
  readonly overall: RelativeHeatCellView | null;
  /** Same order and length as `ProjectHeatmapView.columns`. */
  readonly cells: readonly (RelativeHeatCellView | null)[];
  /** Absent when fewer than 3 members have visible peer data. */
  readonly signal?: ContextSignalView;
}

/** One column per question, named by its current title (a renamed question keeps its id). */
export interface HeatmapColumnView {
  readonly questionId: string;
  readonly title: string;
  /** Review mean of this column: the reference of the relative cells. Null under 3 eligible users. */
  readonly reviewAverage: number | null;
}

export interface ProjectHeatmapView {
  /** Sorted by question order. */
  readonly columns: readonly HeatmapColumnView[];
  /** Review mean of Overall: the reference of the relative Overall cells. */
  readonly reviewAverage: number | null;
  /** Only projects with 3 or more people. Sorted by name, never by value. */
  readonly rows: readonly ProjectRowView[];
}

/**
 * One group of reviewers, never one reviewer (D-03).
 * Grouped by the reviewers' team (D-14). Participation only: nothing derived from
 * ratings or evidence, which could attribute a Peer label (D-03).
 */
export interface CalibrationGroupView {
  readonly groupName: string;
  /** Never fewer than 3. */
  readonly reviewers: number;
  readonly reviewsSubmitted: number;
  readonly reviewsExpected: number;
}

export interface ReviewerCalibrationView {
  /** Empty when any group, or the remainder, would have 1 or 2 reviewers. */
  readonly groups: readonly CalibrationGroupView[];
}

export interface ReviewInsightsView {
  readonly reviewId: string;
  readonly reviewName: string;
  readonly status: InsightReviewStatus;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly windowOpens: IsoDateTime;
  readonly windowCloses: IsoDateTime;
  readonly filters: {
    readonly teams: readonly FilterOptionView[];
    /** Absent when project data is not available. */
    readonly projects?: readonly FilterOptionView[];
    readonly selected: InsightsFilter;
  };
  /** True when the selection has fewer than 3 people: no aggregate below is sent. */
  readonly aggregatesHidden: boolean;
  readonly kpis?: InsightKpisView;
  /** Sorted by person name, so `View answers` pages in the same order. Never by rating. */
  readonly people: readonly PersonRatingRowView[];
  readonly distribution?: RatingDistributionView;
  /** Present when `!aggregatesHidden` and at least one selected user has hidden peer data. */
  readonly hiddenPeople?: HiddenPeopleView;
  /** Self vs peers by competency. Present when `!aggregatesHidden`; question order. */
  readonly competencies?: readonly CompetencyPairView[];
  readonly projects?: ProjectHeatmapView;
  /** HR admin only, always over the whole review (filters never apply). */
  readonly calibration?: ReviewerCalibrationView;
}

/** Evidence of a self-review, the only evidence listed one by one (D-03). */
export type SelfEvidenceView = Pick<EvidenceView, 'type' | 'externalId' | 'title' | 'url'>;

export interface PersonPeerAnswerView {
  readonly label: PeerLabel;
  readonly rating: Rating;
  readonly comment?: string;
}

export interface PersonQuestionAnswersView {
  readonly questionId: string;
  readonly order: number;
  readonly title: string;
  readonly selfRating: Rating | null;
  /** Self fields come only from a submitted self-review, even when peers are hidden. */
  readonly selfComment?: string;
  readonly selfEvidence: readonly SelfEvidenceView[];
  readonly peersAverage: number | null;
  /** Sorted by label. Empty when peers are hidden. */
  readonly peers: readonly PersonPeerAnswerView[];
  /** How many peer answers carry evidence. Peer items are never sent (D-03). */
  readonly peerAnswersWithEvidence: number | null;
}

/** `Summary by Rovo`. The stored `PersonSummary` without its identifiers. */
export interface PersonSummaryView {
  readonly strengths: string;
  readonly whereToGrow: string;
  /** Built from the project signals. Empty when the person has none. */
  readonly context: string;
  readonly generatedAt: IsoDateTime;
}

/** `View answers` inline panel (D-05). */
export interface PersonAnswersView {
  readonly personKey: string;
  readonly displayName: string;
  readonly teamName?: string;
  readonly selfSubmitted: boolean;
  /** Submitted peer reviews, 0 to 3. */
  readonly peersSubmitted: number;
  readonly peersHidden: boolean;
  readonly selfAverage: number | null;
  readonly peersAverage: number | null;
  readonly gap: number | null;
  readonly evidencePercentage: number | null;
  /** Sorted by `order`. */
  readonly questions: readonly PersonQuestionAnswersView[];
  /** The stored summary, generated when the review closes. Reading never generates it. */
  readonly summary?: PersonSummaryView;
  /** D-07: the review is sample data; the page shows `Sample`. */
  readonly isSample?: boolean;
}

export type ThemeTone = 'CONCERN' | 'STRENGTH';

/** `Delivery`, `3 teams` or `mostly Atlas` (D-15). */
export type ThemeScopeView =
  | { readonly kind: 'TEAMS'; readonly count: number }
  | { readonly kind: 'TEAM'; readonly name: string }
  | { readonly kind: 'MOSTLY_PROJECT'; readonly name: string };

export interface ReviewThemeView {
  readonly title: string;
  /** Peer comments the theme was found in, counted by the backend. */
  readonly mentions: number;
  readonly tone: ThemeTone;
  readonly scope?: ThemeScopeView;
}

export interface ReviewThemesView {
  /** True when fewer than 3 people contribute visible peer comments. */
  readonly hidden: boolean;
  /** Only themes mentioned about 3 or more people. */
  readonly themes: readonly ReviewThemeView[];
}

export interface GetInsightsRequest extends InsightsFilter {
  readonly reviewId: string;
}

export type GetInsightsResponse = ReviewInsightsView;

export interface GetReviewThemesRequest extends InsightsFilter {
  readonly reviewId: string;
}

export type GetReviewThemesResponse = ReviewThemesView;

export interface GetPersonAnswersRequest {
  readonly reviewId: string;
  readonly personKey: string;
}

export type GetPersonAnswersResponse = PersonAnswersView;

export interface CloseReviewRequest {
  readonly reviewId: string;
}

export type CloseReviewResponse = ReviewDetailView;

/** Only `Self vs peers by competency` has a sentence, and only in a Closed review (D-18). */
export type ReviewSentenceKey = 'competencies';

export interface ReviewSummariesView {
  /**
   * True when no sentence will ever come: Open review, fewer than 3 people in the selection or
   * fewer than 2 competencies with self and peer averages. The UI shows no loading indicator.
   */
  readonly hidden: boolean;
  /** Only keys that have a sentence. Empty when the LLM failed: the next visit tries again. */
  readonly sentences: Readonly<Partial<Record<ReviewSentenceKey, string>>>;
}

export interface GetReviewSummariesRequest extends InsightsFilter {
  readonly reviewId: string;
}

export type GetReviewSummariesResponse = ReviewSummariesView;
