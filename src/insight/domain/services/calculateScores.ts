/** Shared arithmetic of every insight (D-15). Halves round up. */

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

export const meanOf = (values: readonly number[]): number | null =>
  values.length === 0 ? null : sum(values) / values.length;

/** One decimal of an already computed number. `+ 0` turns `-0` into `0`. */
export const toOneDecimal = (value: number): number => Math.round(value * 10) / 10 + 0;

/** One-decimal average. Multiplies before dividing so that halves stay exact. */
export const averageOf = (values: readonly number[]): number | null =>
  values.length === 0 ? null : Math.round((sum(values) * 10) / values.length) / 10 + 0;

/** Difference of two one-decimal numbers, without floating point noise. */
export const differenceOf = (left: number | null, right: number | null): number | null =>
  left === null || right === null ? null : (Math.round(left * 10) - Math.round(right * 10)) / 10;

/** Mean of the per-person gaps, added in tenths to avoid floating point noise. */
export const meanGapOf = (gaps: readonly (number | null)[]): number | null => {
  const meanTenths = meanOf(gaps.flatMap((gap) => (gap === null ? [] : [Math.round(gap * 10)])));
  return meanTenths === null ? null : Math.round(meanTenths) / 10 + 0;
};

/** Integer percentage. Null when there is nothing to count. */
export const percentageOf = (part: number, total: number): number | null =>
  total === 0 ? null : Math.round((part / total) * 100);

export const evidencePercentageOf = (
  answers: readonly { readonly hasEvidence: boolean }[],
): number | null =>
  percentageOf(answers.filter((answer) => answer.hasEvidence).length, answers.length);
