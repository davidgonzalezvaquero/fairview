/** Display formatting only: every value and change arrives already calculated by the backend. */
import type { CompetencyTrendRowView, CrossPeriodReviewView } from '@shared/types';
import { formatPeriod } from '../../reviews/utils/format';

/** Column titles must be unique: repeated review names also show their period or position. */
export const reviewHeaders = (reviews: readonly CrossPeriodReviewView[]): readonly string[] => {
  const names = reviews.map((review) => review.reviewName);
  const labels = reviews.map((review) =>
    names.indexOf(review.reviewName) === names.lastIndexOf(review.reviewName)
      ? review.reviewName
      : `${review.reviewName} (${formatPeriod(review.periodFrom, review.periodTo)})`,
  );
  return labels.map((label, index) =>
    labels.indexOf(label) === index ? label : `${label} (${index + 1})`,
  );
};

export interface CompetencyPoint {
  readonly review: string;
  readonly peers: number | null;
  readonly self: number | null;
}

/** One chart point per review for ONE competency (small multiples). */
export const competencyPoints = (
  headers: readonly string[],
  row: CompetencyTrendRowView,
): readonly CompetencyPoint[] =>
  headers.map((review, index) => ({
    review,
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

/** `↑ 0.1 vs Q3`: sign and size come from the backend; zero has no arrow. */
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

export const evidenceChartData = (
  headers: readonly string[],
  values: readonly (number | null)[],
): readonly { readonly review: string; readonly percent: number | null }[] =>
  headers.map((review, index) => ({ review, percent: values[index] ?? null }));
