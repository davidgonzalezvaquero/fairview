/** Dates the wizard proposes for a new review, as `YYYY-MM-DD`. */
export interface DefaultReviewDates {
  readonly periodFrom: string;
  readonly periodTo: string;
  readonly windowOpens: string;
  readonly windowCloses: string;
}

const WINDOW_DAYS = 14;

/** Out of range months and days roll over to the neighbouring month or year. */
const toDay = (year: number, month: number, day: number): string =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

/**
 * The last complete calendar quarter, so the period already has work to assign peers and
 * suggest evidence from, and a two-week window from today. `today` is read in the user's
 * local time.
 */
export const defaultReviewDates = (today: Date): DefaultReviewDates => {
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  const quarterStart = month - (month % 3);
  return {
    periodFrom: toDay(year, quarterStart - 3, 1),
    // Day 0 is the last day of the month before.
    periodTo: toDay(year, quarterStart, 0),
    windowOpens: toDay(year, month, day),
    windowCloses: toDay(year, month, day + WINDOW_DAYS),
  };
};
