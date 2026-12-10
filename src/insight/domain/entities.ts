import type { Answer, Assignment, Participant, Question, Review } from '../../shared/types';

export type {
  Answer,
  Assignment,
  CalibrationGroupView,
  CompetencyPairView,
  CompetencyTrendRowView,
  CrossPeriodFilter,
  CrossPeriodInsightsView,
  CrossPeriodKpisView,
  CrossPeriodRange,
  CrossPeriodSentenceKey,
  CrossPeriodSummariesView,
  CrossPeriodThemesView,
  CrossPeriodThemeView,
  GetMyResultDetailResponse,
  GetMyResultsResponse,
  HiddenPeopleView,
  InsightKpisView,
  InsightsFilter,
  MyResultDetailView,
  MyResultQuestionView,
  MyResultRowView,
  Participant,
  PersonAnswersView,
  PersonRatingRowView,
  PersonSummary,
  PersonSummaryView,
  ProjectHeatmapView,
  Question,
  RatingDistributionView,
  RelativeHeatBand,
  RelativeHeatCellView,
  Review,
  ReviewerCalibrationView,
  ReviewInsightsView,
  ReviewSentenceKey,
  ReviewSummariesView,
  ReviewThemesView,
  ReviewThemeView,
  TeamTrendRowView,
  ThemeTrend,
} from '../../shared/types';

/** An answer of a submitted assignment. Backend only. */
export interface InsightAnswer extends Answer {
  /** Evidence items are never loaded for insights: only whether there is any (D-03). */
  readonly hasEvidence: boolean;
}

/** Raw material of every insight. Holds accountIds: never returned or logged (D-03). */
export interface ReviewInsightData {
  readonly participants: readonly Participant[];
  /** Non-removed assignments of the review, self and peer. */
  readonly assignments: readonly Assignment[];
  /** Only answers of `SUBMITTED` assignments. */
  readonly answers: readonly InsightAnswer[];
}

/** Who is asking, resolved by the resolver from the authoritative identity. */
export interface InsightViewer {
  readonly actorAccountId: string;
  readonly isHrAdmin: boolean;
}

/** `TEAM` = the participants whose `managerAccountId` is the viewer (D-04). */
export type InsightScope =
  { readonly kind: 'ALL' } | { readonly kind: 'TEAM'; readonly accountIds: ReadonlySet<string> };

/** A Jira project with issues of the period (D-13). */
export interface ProjectMembership {
  readonly projectKey: string;
  readonly projectName: string;
  /** Participants of the review who worked on the project in the period. Backend only. */
  readonly memberAccountIds: readonly string[];
}

/** One CLOSED review of the comparison (FV-9). Holds accountIds: backend only (D-03). */
export interface PeriodSlice {
  readonly review: Review;
  readonly questions: readonly Question[];
  readonly data: ReviewInsightData;
  /** accountIds of this review after scope and team filter. */
  readonly personIds: readonly string[];
  /** accountIds in the viewer's scope BEFORE the team filter: reference of relative cells. */
  readonly scopePersonIds: readonly string[];
}

export type TrendDirection = 'UP' | 'DOWN' | 'FLAT' | 'MIXED';

/** One series of an aggregate figure over the reviews shown. Numbers only (D-03). */
export interface TrendSeriesFact {
  readonly unit: 'RATING' | 'PERCENT' | 'GAP';
  /** Period labels such as `Q2 2026`, oldest first. */
  readonly periods: readonly string[];
  /** Same length as `periods`. A series with a hidden (null) value is never built. */
  readonly values: readonly number[];
  /** Latest minus previous. */
  readonly change: number;
  /** Latest minus first. */
  readonly changeSinceFirst: number;
  /** `MIXED` unless every step of the series moves the same way. */
  readonly direction: TrendDirection;
  /** Latest steps in a row that move like the last one. */
  readonly streak: number;
}

export interface AcrossReviewsFacts {
  readonly peerAverage?: TrendSeriesFact;
  readonly ratingsWithEvidence?: TrendSeriesFact;
  readonly completion?: TrendSeriesFact;
  /** `closing`: the absolute gap of the latest review is smaller than the previous one. */
  readonly selfPeersGap?: TrendSeriesFact & { readonly closing: boolean };
  /** Latest review against the previous one, over the competencies with a visible change. */
  readonly competencies?: {
    readonly total: number;
    readonly up: number;
    readonly flat: number;
    /** Competency names, sorted. */
    readonly down: readonly string[];
  };
}

export interface ReviewCompetencyFacts {
  /** Question order. `gap` is self minus peers, one decimal. */
  readonly competencies: readonly {
    readonly name: string;
    readonly self: number;
    readonly peers: number;
    readonly gap: number;
  }[];
  /** Name of the competency with the largest absolute gap. */
  readonly biggestGap: string;
  /** Name of the competency with the smallest absolute gap. Never the same as `biggestGap`. */
  readonly closestGap: string;
}

export type InsightSentenceInput =
  | { readonly kind: 'ACROSS_REVIEWS'; readonly facts: AcrossReviewsFacts }
  | { readonly kind: 'REVIEW'; readonly facts: ReviewCompetencyFacts };

/** Sentence by key. Only keys that have a sentence. */
export type InsightSentences = Readonly<Record<string, string>>;
