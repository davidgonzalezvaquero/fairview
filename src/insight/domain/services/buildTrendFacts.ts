import type { TrendDirection, TrendSeriesFact } from '../entities';
import { differenceOf } from './calculateScores';

const MIN_REVIEWS = 2;

const signOf = (step: number): -1 | 0 | 1 => (step > 0 ? 1 : step < 0 ? -1 : 0);

const directionOf = (signs: readonly (-1 | 0 | 1)[]): TrendDirection => {
  if (signs.every((sign) => sign === 1)) return 'UP';
  if (signs.every((sign) => sign === -1)) return 'DOWN';
  if (signs.every((sign) => sign === 0)) return 'FLAT';
  return 'MIXED';
};

/**
 * One series of the comparison as numbers the LLM only has to word. A series with any hidden
 * (null) value, or with fewer than 2 reviews, gives nothing: the LLM never learns it exists (D-03).
 * The backend decides direction and streak; the LLM never calculates.
 */
export const buildTrendFacts = (
  periods: readonly string[],
  values: readonly (number | null)[],
  unit: TrendSeriesFact['unit'],
): TrendSeriesFact | undefined => {
  const known = values.filter((value): value is number => value !== null);
  if (known.length < MIN_REVIEWS || known.length !== values.length) return undefined;
  if (periods.length !== values.length) return undefined;

  const steps = known.slice(1).map((value, index) => differenceOf(value, known[index] ?? null) ?? 0);
  const signs = steps.map(signOf);
  const last = signs[signs.length - 1] ?? 0;
  let streak = 0;
  while (streak < signs.length && signs[signs.length - 1 - streak] === last) streak += 1;

  return {
    unit,
    periods: [...periods],
    values: known,
    change: steps[steps.length - 1] ?? 0,
    changeSinceFirst: differenceOf(known[known.length - 1] ?? null, known[0] ?? null) ?? 0,
    direction: directionOf(signs),
    streak,
  };
};
