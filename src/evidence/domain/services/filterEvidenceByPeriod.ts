import type { FilterEvidenceByPeriod } from '../ports';

/** UTC calendar day (`YYYY-MM-DD`), or undefined when the date cannot be read. */
const toDay = (value: string): string | undefined => {
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().slice(0, 10);
};

/** Keeps the items with at least one activity day inside the period, both days included. */
export const filterEvidenceByPeriod: FilterEvidenceByPeriod = (candidates, period) => {
  const from = toDay(period.periodFrom);
  const to = toDay(period.periodTo);
  if (!from || !to) return [];

  return candidates.filter((candidate) =>
    candidate.activityDates.some((date) => {
      const day = toDay(date);
      return day !== undefined && day >= from && day <= to;
    }),
  );
};
