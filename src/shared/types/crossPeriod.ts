/**
 * FV-9 views: comparison between CLOSED reviews (.claude/plans/contracts/block4.md).
 *
 * D-03: no DTO here carries a person, a personKey, a count of people or comments, or any
 * other identifier of a reviewer or reviewee. Every number belongs to ONE review: nothing
 * is pooled across reviews. All values and changes are calculated in the backend.
 *
 * `null` = no value or hidden (fewer than 3 people); the two are never told apart.
 *
 * Formulas, `previous period`, trend rule and history of themes are not in the Definition:
 * accepted by the user as D-18 (docs/DECISIONS.md).
 */
import type { IsoDateTime } from './domain';
import type { FilterOptionView, GapDirection, RelativeHeatCellView, ThemeTone } from './insights';

/** `Last 3 reviews` or `Last 2 years`. */
export type CrossPeriodRange = 'LAST_3_REVIEWS' | 'LAST_2_YEARS';

export interface CrossPeriodFilter {
  readonly range: CrossPeriodRange;
  /** Team of the reviewed people. Never the team of the reviewers (D-03). */
  readonly teamId?: string;
}

/** One column of the comparison: one CLOSED review. */
export interface CrossPeriodReviewView {
  readonly reviewId: string;
  /** Full name: tooltips and the evidence table. */
  readonly reviewName: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  /**
   * `Q4 2026`: the calendar quarter of `periodTo`. A review that shares its quarter with another
   * shown review uses the month range (`Jul–Oct 2026`) instead. Unique among `reviews`. Calculated
   * in the backend (D-07 point 15).
   */
  readonly periodLabel: string;
  /** `periodLabel` without the year when every shown review ends in the same year (`Q4`). Unique among `reviews`. */
  readonly periodShortLabel: string;
}

/** Value of the latest review shown and its change against the one before it. */
export interface PeriodKpiView {
  readonly value: number | null;
  /** Latest minus previous, in the unit of `value`. Null if either side has no value. */
  readonly change: number | null;
  /**
   * Value of every review shown, for the KPI mini bars (Propuestas de mejora, bloque 06).
   * Same order and length as `reviews`; the last item equals `value`. Same formula and hiding rule.
   */
  readonly history: readonly (number | null)[];
}

export interface PeriodGapKpiView extends PeriodKpiView {
  readonly direction: GapDirection | null;
}

export interface CrossPeriodKpisView {
  /** Average peer rating, one decimal. */
  readonly peerAverage: PeriodKpiView;
  /** Percentage of peer answers with evidence; `change` in percentage points. */
  readonly ratingsWithEvidence: PeriodKpiView;
  /** Submitted over expected assignments, percentage; `change` in percentage points. */
  readonly completion: PeriodKpiView;
  /** Self minus peers, one decimal. */
  readonly selfPeersGap: PeriodGapKpiView;
}

export interface CompetencyTrendRowView {
  readonly competency: string;
  /** Average peer rating. Same order and length as `reviews`. */
  readonly values: readonly (number | null)[];
  /**
   * Average self rating of the same people, for the Self line (Propuestas de mejora, bloque 06).
   * Same order and length as `reviews`; null under the same 3-people rule as `values`.
   */
  readonly selfValues: readonly (number | null)[];
  /** Latest minus previous review of `values`, one decimal. Null if either side has no value. */
  readonly change: number | null;
}

/** One row of the team heatmap. */
export interface TeamTrendRowView {
  readonly teamId: string;
  readonly teamName: string;
  /** Average peer rating relative to the mean of the same review. Same order and length as `reviews`. */
  readonly cells: readonly (RelativeHeatCellView | null)[];
}

export interface CrossPeriodInsightsView {
  readonly filters: {
    readonly selected: CrossPeriodFilter;
    /** Teams with a readable name in the viewer's scope, in any CLOSED review. By name. */
    readonly teams: readonly FilterOptionView[];
  };
  /**
   * True with fewer than 2 CLOSED reviews with answers in the viewer's scope, counted before the
   * range: then `reviews`, `competencies`, `evidenceByReview` and `teams` are empty and no `kpis`.
   */
  readonly notEnoughReviews: boolean;
  /** Oldest first. Only CLOSED reviews with answers. Empty when none matches. */
  readonly reviews: readonly CrossPeriodReviewView[];
  /**
   * The periods of `reviews` for the context line: `Q2, Q3 and Q4 2026`. The UI appends
   * `. Only closed reviews with answers are included. Groups under 3 people are hidden. No rankings.`
   * Empty string when `reviews` is empty.
   */
  readonly periodsText: string;
  /** True if any review in `reviews` is a sample review (D-07). False when `reviews` is empty (also with `notEnoughReviews`). */
  readonly includesSampleData: boolean;
  /** Absent when `reviews` is empty. */
  readonly kpis?: CrossPeriodKpisView;
  /** Sorted by name. */
  readonly competencies: readonly CompetencyTrendRowView[];
  /** Percentage of peer answers with evidence. Same order and length as `reviews`. */
  readonly evidenceByReview: readonly (number | null)[];
  /** Sorted by team name. Never by value. */
  readonly teams: readonly TeamTrendRowView[];
}

export type ThemeTrend = 'UP' | 'STABLE' | 'DOWN';

/** No mentions or per-period counts: only the direction. */
export interface CrossPeriodThemeView {
  readonly title: string;
  readonly tone: ThemeTone;
  readonly trend: ThemeTrend;
}

export interface CrossPeriodThemesView {
  /** True without two reviews, each with comments about 3 or more people. */
  readonly hidden: boolean;
  readonly themes: readonly CrossPeriodThemeView[];
}

export type GetCrossPeriodInsightsRequest = CrossPeriodFilter;

export type GetCrossPeriodInsightsResponse = CrossPeriodInsightsView;

export type GetCrossPeriodThemesRequest = CrossPeriodFilter;

export type GetCrossPeriodThemesResponse = CrossPeriodThemesView;

export type CrossPeriodSentenceKey =
  | 'peerAverage'
  | 'ratingsWithEvidence'
  | 'completion'
  | 'selfPeersGap'
  | 'competencies'
  | 'evidence';

/**
 * Sentences written by the LLM about the numbers on screen, stored by the backend (D-18, note of
 * 2026-12-10). Never about people (D-03). They carry no accountId, name or count of people.
 */
export interface CrossPeriodSummariesView {
  /**
   * True when no sentence will ever come for this view (fewer than 2 reviews, or no series with
   * a visible value in every review): the UI shows neither sentences nor a loading indicator.
   */
  readonly hidden: boolean;
  /** Only keys that have a sentence. Empty when the LLM failed: the next visit tries again. */
  readonly sentences: Readonly<Partial<Record<CrossPeriodSentenceKey, string>>>;
}

export type GetCrossPeriodSummariesRequest = CrossPeriodFilter;

export type GetCrossPeriodSummariesResponse = CrossPeriodSummariesView;
