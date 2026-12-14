import { labelReviewPeriods, type PeriodToLabel } from '../../../shared/labelReviewPeriods';

/** Name of the Open sample review, whatever the number of teams (D-07 point 15). */
export const OPEN_SAMPLE_NAME = 'Sample – In progress';

/**
 * Names of the Closed sample reviews, one per period in the order received: `Sample – Q4 2026`.
 * The label is the one `Insights across reviews` uses (`labelReviewPeriods`): the quarter of
 * `periodTo` (`Year 2025` for the annual one), or the month range when two periods of the set fall in the same quarter (the step
 * of 91 days allows it), so the name and the chart agree.
 */
export const formatClosedSampleNames = (periods: readonly PeriodToLabel[]): readonly string[] =>
  labelReviewPeriods(periods).map(({ label }) => `Sample – ${label}`);
