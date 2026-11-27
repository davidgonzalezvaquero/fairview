import type { ReviewStatus } from '@shared/types';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const STATUS_LABELS: Readonly<Record<ReviewStatus, string>> = {
  DRAFT: 'Draft',
  OPEN: 'Open',
  CLOSED: 'Closed',
};

export const statusLabel = (status: ReviewStatus): string => STATUS_LABELS[status];

export const formatDate = (value: string): string => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
};

export const formatPeriod = (from: string, to: string): string =>
  `${formatDate(from)} – ${formatDate(to)}`;
