import type { InsightAnswer, RelativeHeatBand, RelativeHeatCellView } from '../entities';
import { averageOf, differenceOf } from './calculateScores';

/**
 * Band of a delta already rounded to one decimal (block 06, R2). Compared in whole tenths so
 * that -0.5 is `CLEARLY_LOWER` and -0.2 is `SLIGHTLY_LOWER` without floating point noise.
 */
export const bandOfDelta = (delta: number): RelativeHeatBand => {
  const tenths = Math.round(delta * 10);
  if (tenths <= -5) return 'CLEARLY_LOWER';
  return tenths <= -2 ? 'SLIGHTLY_LOWER' : 'SIMILAR_OR_HIGHER';
};

/** One-decimal mean of the answers a reference is built from. Null if there are none. */
export const referenceAverageOf = (answers: readonly InsightAnswer[]): number | null =>
  averageOf(answers.map((answer) => answer.rating));

/**
 * Group mean against the reference of the same column. Null without answers or without
 * reference. The delta uses the rounded values, and the band the rounded delta.
 */
export const relativeCellOf = (
  answers: readonly { readonly rating: number }[],
  reference: number | null,
): RelativeHeatCellView | null => {
  const value = averageOf(answers.map((answer) => answer.rating));
  const delta = differenceOf(value, reference);
  if (value === null || delta === null) return null;
  return { value, delta, band: bandOfDelta(delta) };
};
