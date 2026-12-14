/** Display formatting only: every value and change arrives already calculated by the backend. */
import type {
  CompetencyTrendRowView,
  CrossPeriodRange,
  CrossPeriodReviewView,
} from '@shared/types';

/** Names of the ranges: the options of the filter and the line under each KPI card. */
export const RANGE_LABEL: Readonly<Record<CrossPeriodRange, string>> = {
  LAST_3_REVIEWS: 'Last 3 reviews',
  LAST_2_YEARS: 'Last 2 years',
};

/** Short period labels (`Q4 '26`, `2025`), unique among the shown reviews: the backend calculates them. */
export const shortLabels = (reviews: readonly CrossPeriodReviewView[]): readonly string[] =>
  reviews.map((review) => review.periodShortLabel);

/** Full period labels (`Q4 2026`), for text that is read rather than drawn. */
export const periodLabels = (reviews: readonly CrossPeriodReviewView[]): readonly string[] =>
  reviews.map((review) => review.periodLabel);

export interface CompetencyPoint {
  /** Short period label, shown on the x axis. */
  readonly review: string;
  /** Full period and review name, for the tooltip. */
  readonly title: string;
  readonly peers: number | null;
  readonly self: number | null;
}

/** `Q4 2026 · Review name`: the heading of every chart tooltip. */
export const tooltipTitle = (review: CrossPeriodReviewView): string =>
  `${review.periodLabel} · ${review.reviewName}`;

/** One chart point per review for ONE competency (small multiples). */
export const competencyPoints = (
  reviews: readonly CrossPeriodReviewView[],
  row: CompetencyTrendRowView,
): readonly CompetencyPoint[] =>
  reviews.map((item, index) => ({
    review: item.periodShortLabel,
    title: tooltipTitle(item),
    peers: row.values[index] ?? null,
    self: row.selfValues[index] ?? null,
  }));

/** Latest review that has a value, as the backend sent it. */
export const lastValue = (values: readonly (number | null)[]): number | null => {
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const value = values[index];
    if (value !== null && value !== undefined) return value;
  }
  return null;
};

/** `↑ 0.1` / `↓ 0.1` / `0.0` next to a value; null shows nothing. Sign and size come from the backend. */
export const changeText = (change: number | null): string | null => {
  if (change === null) return null;
  const arrow = change > 0 ? '↑ ' : change < 0 ? '↓ ' : '';
  return `${arrow}${Math.abs(change).toFixed(1)}`;
};

/** `↑ 0.1 vs Q3 2026`: sign and size come from the backend; zero has no arrow. */
export const deltaText = (
  change: number | null,
  previousName: string | null,
  unit: 'rating' | 'points',
): string | null => {
  if (change === null || previousName === null) return null;
  const arrow = change > 0 ? '↑ ' : change < 0 ? '↓ ' : '';
  const size = unit === 'points' ? `${Math.abs(change)} pts` : Math.abs(change).toFixed(1);
  return `${arrow}${size} vs ${previousName}`;
};
