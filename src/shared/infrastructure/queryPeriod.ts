/**
 * A review period as the Jira and Teamwork Graph adapters query it: whole days, with an
 * exclusive upper bound so the last day is fully included.
 */
export interface Period {
  readonly from: string;
  /** Last day of the period. */
  readonly to: string;
  /** First day after the period, so `periodTo` is fully included. */
  readonly toExclusive: string;
}

export const DAY_MS = 86_400_000;
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

const toDay = (value: string): string => {
  const day = DATE_PREFIX.exec(value)?.[0];
  if (!day) throw new Error('Invalid review period date');
  return day;
};

export const toPeriod = (periodFrom: string, periodTo: string): Period => {
  const to = toDay(periodTo);
  const next = new Date(Date.parse(`${to}T00:00:00Z`) + DAY_MS);
  return { from: toDay(periodFrom), to, toExclusive: next.toISOString().slice(0, 10) };
};
