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

/** `Jan 1 – Mar 31, 2027`: the year is written once when both dates share it (wireframe 01). */
export const formatPeriod = (from: string, to: string): string => {
  const start = formatDate(from);
  const end = formatDate(to);
  const year = /, \d{4}$/.exec(end)?.[0];
  const shortStart = year && start.endsWith(year) ? start.slice(0, -year.length) : start;
  return `${shortStart} – ${end}`;
};
