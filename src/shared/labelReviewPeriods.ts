import { formatPeriodRange } from './formatPeriodRange';

export interface PeriodToLabel {
  readonly periodFrom: string;
  readonly periodTo: string;
}

export interface PeriodLabels {
  /** `Q4 2026`; the month range if another period of the list ends in the same quarter. Unique in the list. */
  readonly label: string;
  /** `label` without the year when every period of the list ends in the same year. Unique in the list. */
  readonly shortLabel: string;
}

interface Core {
  readonly text: string;
  /** Year of `periodTo`. */
  readonly year: number;
  /** The text already carries a year at each end: it is never shortened. */
  readonly crossesYear: boolean;
}

const yearOf = (day: string): number => new Date(`${day.slice(0, 10)}T00:00:00.000Z`).getUTCFullYear();

const quarterOf = (period: PeriodToLabel): Core => {
  const month = new Date(`${period.periodTo.slice(0, 10)}T00:00:00.000Z`).getUTCMonth();
  const year = yearOf(period.periodTo);
  return { text: `Q${Math.floor(month / 3) + 1} ${year}`, year, crossesYear: false };
};

const rangeOf = (period: PeriodToLabel): Core => {
  const text = formatPeriodRange(period.periodFrom, period.periodTo);
  return { text, year: yearOf(period.periodTo), crossesYear: yearOf(period.periodFrom) !== yearOf(period.periodTo) };
};

const countBy = (values: readonly string[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
};

/**
 * Label of each period, in the order received. Used by the sample review names and by
 * `Insights across reviews`, so both always agree (D-07 point 15):
 * 1. The calendar quarter of `periodTo` (UTC): `Q4 2026`.
 * 2. Only periods that would repeat a label use the month range instead (`Jul–Oct 2026`).
 * 3. Whatever still repeats gets ` (1)`, ` (2)`... in the order received.
 */
export const labelReviewPeriods = (periods: readonly PeriodToLabel[]): readonly PeriodLabels[] => {
  const quarters = periods.map(quarterOf);
  const quarterCounts = countBy(quarters.map((core) => core.text));
  const cores = periods.map((period, index) => {
    const quarter = quarters[index] as Core;
    return (quarterCounts.get(quarter.text) ?? 0) > 1 ? rangeOf(period) : quarter;
  });

  const coreCounts = countBy(cores.map((core) => core.text));
  const seen = new Map<string, number>();
  const suffixes = cores.map((core) => {
    if ((coreCounts.get(core.text) ?? 0) <= 1) return '';
    const ordinal = (seen.get(core.text) ?? 0) + 1;
    seen.set(core.text, ordinal);
    return ` (${ordinal})`;
  });

  const sameYear = cores.every((core) => core.year === cores[0]?.year);
  return cores.map((core, index): PeriodLabels => {
    const suffix = suffixes[index] ?? '';
    const shortened =
      sameYear && !core.crossesYear ? core.text.replace(/ \d{4}$/, '') : core.text;
    return { label: `${core.text}${suffix}`, shortLabel: `${shortened}${suffix}` };
  });
};

const QUARTER_LABEL = /^Q([1-4]) (\d{4})$/;

const joinWithAnd = (items: readonly string[]): string =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1] as string}`;

/**
 * The periods as the context line of `Insights across reviews` shows them: `Q2, Q3 and Q4 2026`
 * when they are all quarters of one year, otherwise the full labels (`Q4 2025, Q1 2026 and Q2 2026`).
 */
export const describeReviewPeriods = (labels: readonly string[]): string => {
  const parsed = labels.map((label) => QUARTER_LABEL.exec(label));
  const years = new Set(parsed.map((match) => match?.[2]));
  if (labels.length > 1 && parsed.every((match) => match !== null) && years.size === 1) {
    const quarters = parsed.map((match) => `Q${match?.[1] ?? ''}`);
    return `${joinWithAnd(quarters)} ${[...years][0] as string}`;
  }
  return joinWithAnd(labels);
};
