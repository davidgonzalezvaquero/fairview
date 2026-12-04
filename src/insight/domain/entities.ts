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
