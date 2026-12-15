import type { RandomSource } from '../../../assignment/domain/ports';
import type { Rating } from '../../../shared/types';
import {
  SAMPLE_COMPETENCY_PERIOD_OFFSET,
  SAMPLE_PERIOD_PROFILES,
  type RatingWeight,
  type SamplePeriodProfile,
} from '../sampleConstants';

export interface PickSampleRatingOptions {
  /** `k`: 0 is the most recent period. */
  readonly periodIndex: number;
  /** 1 to 5, the order of the question. */
  readonly competencyOrder: number;
  readonly isSelf: boolean;
  /**
   * Points added to the draw (story of the REVIEWED person, never of the reviewer: D-03). For a Self
   * rating, giving it replaces the usual lift of the period. Absent = no shift (and the lift for Self).
   */
  readonly shift?: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** The profile of the period, moved per competency so the lines of a chart are not parallel. */
export const profileFor = (periodIndex: number, competencyOrder = 0): SamplePeriodProfile => {
  const last = SAMPLE_PERIOD_PROFILES.length - 1;
  const offset = SAMPLE_COMPETENCY_PERIOD_OFFSET[competencyOrder - 1] ?? 0;
  return SAMPLE_PERIOD_PROFILES[clamp(periodIndex + offset, 0, last)] as SamplePeriodProfile;
};

const roundShift = (shift: number, random: RandomSource): number => {
  const whole = Math.floor(shift);
  const fraction = shift - whole;
  // Random rounding keeps the expected value; no draw is consumed without a fraction.
  return whole + (fraction > 0 && random.nextInt(1000) < Math.round(fraction * 1000) ? 1 : 0);
};

const draw = (weights: readonly RatingWeight[], random: RandomSource): Rating => {
  const total = weights.reduce((sum, item) => sum + item.weight, 0);
  let value = random.nextInt(total);
  for (const item of weights) {
    if (value < item.weight) return item.rating;
    value -= item.weight;
  }
  return (weights[weights.length - 1] as RatingWeight).rating;
};

/**
 * Made-up rating for a sample answer. Only a person with evidence can get 1 or 5, so every
 * 1 or 5 can carry evidence (AGENTS.md section 7). The distribution depends on the period and the
 * competency; only the random source decides: never ids, scores or signals (D-03). The Self
 * rating is drawn like a peer one and, with the chance of the period, goes one point up.
 */
export const pickSampleRating = (
  hasEvidence: boolean,
  random: RandomSource,
  options: PickSampleRatingOptions,
): Rating => {
  const profile = profileFor(options.periodIndex, options.competencyOrder);
  const drawn = draw(hasEvidence ? profile.peerWithEvidence : profile.peerWithoutEvidence, random);
  const floor = hasEvidence ? 1 : 2;
  const ceiling = hasEvidence ? 5 : 4;
  if (options.shift !== undefined) {
    const shifted = drawn + roundShift(options.shift, random);
    return Math.min(ceiling, Math.max(floor, shifted)) as Rating;
  }
  if (!options.isSelf || random.nextInt(100) >= profile.selfLiftPercent) return drawn;
  return Math.min(ceiling, drawn + 1) as Rating;
};
