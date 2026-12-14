import { formatPeriodRange } from './formatPeriodRange';

export interface PeriodToLabel {
  readonly periodFrom: string;
  readonly periodTo: string;
}

export interface PeriodLabels {
  /** `Q4 2026`, `Year 2025` or, for a repeated quarter, the month range. Unique in the list. */
  readonly label: string;
  /** `Q4 '26`, `2025` or `Jul–Oct '26`: always with the year. Unique in the list. */
  readonly shortLabel: string;
}

/** A period this long, both ends included, is a year and not a quarter. */
const ANNUAL_DAYS = 330;
const DAY_MS = 86_400_000;

interface Core {
  readonly text: string;
  readonly short: string;
}

const utcDay = (day: string): Date => new Date(`${day.slice(0, 10)}T00:00:00.000Z`);

const yearOf = (day: string): number => utcDay(day).getUTCFullYear();

const isAnnual = ({ periodFrom, periodTo }: PeriodToLabel): boolean =>
  (utcDay(periodTo).getTime() - utcDay(periodFrom).getTime()) / DAY_MS + 1 >= ANNUAL_DAYS;

/** `Q4 2026` to `Q4 '26`. */
const shortenYear = (text: string): string => text.replace(/ \d{2}(\d{2})$/, " '$1");

const annualOf = (period: PeriodToLabel): Core => {
  const year = yearOf(period.periodTo);
  return { text: `Year ${year}`, short: String(year) };
};

const quarterOf = (period: PeriodToLabel): Core => {
  const month = utcDay(period.periodTo).getUTCMonth();
  const text = `Q${Math.floor(month / 3) + 1} ${yearOf(period.periodTo)}`;
  return { text, short: shortenYear(text) };
};

/** A range across two years carries both and is never shortened. */
const rangeOf = (period: PeriodToLabel): Core => {
  const text = formatPeriodRange(period.periodFrom, period.periodTo);
  const crossesYear = yearOf(period.periodFrom) !== yearOf(period.periodTo);
  return { text, short: crossesYear ? text : shortenYear(text) };
};

const countBy = (values: readonly string[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
};

/**
 * Label of each period, in the order received. Used by the sample review names and by
 * `Insights across reviews`, so both always agree (D-07 point 15):
 * 1. A period of 330 days or more is a year: `Year 2025`, the year of `periodTo` (UTC).
 * 2. Otherwise the calendar quarter of `periodTo`: `Q4 2026`.
 * 3. Only periods that would repeat a quarter use the month range instead (`Jul–Oct 2026`).
 * 4. Whatever still repeats gets ` (1)`, ` (2)`... in the order received.
 */
export const labelReviewPeriods = (periods: readonly PeriodToLabel[]): readonly PeriodLabels[] => {
  const firstChoices = periods.map((period) =>
    isAnnual(period) ? annualOf(period) : quarterOf(period),
  );
  const firstCounts = countBy(firstChoices.map((core) => core.text));
  const cores = periods.map((period, index) => {
    const first = firstChoices[index] as Core;
    return !isAnnual(period) && (firstCounts.get(first.text) ?? 0) > 1 ? rangeOf(period) : first;
  });

  const coreCounts = countBy(cores.map((core) => core.text));
  const seen = new Map<string, number>();
  const suffixes = cores.map((core) => {
    if ((coreCounts.get(core.text) ?? 0) <= 1) return '';
    const ordinal = (seen.get(core.text) ?? 0) + 1;
    seen.set(core.text, ordinal);
    return ` (${ordinal})`;
  });

  return cores.map((core, index): PeriodLabels => {
    const suffix = suffixes[index] ?? '';
    return { label: `${core.text}${suffix}`, shortLabel: `${core.short}${suffix}` };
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
