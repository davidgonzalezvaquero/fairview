/** Display formatting only: every value and change arrives already calculated by the backend. */
import type { CrossPeriodReviewView } from '@shared/types';
import { formatSigned } from '../../insights/utils/format';
import { formatPeriod } from '../../reviews/utils/format';

const formatSignedPercent = (value: number | null): string => {
  if (value === null) return '—';
  return `${value < 0 ? '−' : '+'}${Math.abs(value)}%`;
};

const changeDetail = (change: string): string => `${change} vs. previous review`;

export const ratingChange = (value: number | null): string => changeDetail(formatSigned(value));

export const percentChange = (value: number | null): string =>
  changeDetail(formatSignedPercent(value));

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
