const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

interface MonthYear {
  readonly month: string;
  readonly year: number;
}

/** Month (English, 3 letters) and year of a `YYYY-MM-DD` day, in UTC. */
const monthYearOf = (day: string): MonthYear => {
  const date = new Date(`${day.slice(0, 10)}T00:00:00.000Z`);
  return { month: MONTHS[date.getUTCMonth()] as string, year: date.getUTCFullYear() };
};

/**
 * Months of a period: `Sep–Dec 2026`, or with a year at each end when it crosses a year,
 * `Nov 2025–Feb 2026` (D-07 point 14).
 */
export const formatSamplePeriod = (periodFrom: string, periodTo: string): string => {
  const from = monthYearOf(periodFrom);
  const to = monthYearOf(periodTo);
  return from.year === to.year
    ? `${from.month}–${to.month} ${to.year}`
    : `${from.month} ${from.year}–${to.month} ${to.year}`;
};

/** Name of a Closed sample review: `Sample – DEISER – Sep–Dec 2026`. */
export const formatClosedSampleName = (
  teamName: string,
  period: { readonly periodFrom: string; readonly periodTo: string },
): string => `Sample – ${teamName} – ${formatSamplePeriod(period.periodFrom, period.periodTo)}`;

/** Name of the Open sample review. */
export const formatOpenSampleName = (teamName: string): string =>
  `Sample – ${teamName} – In progress`;
