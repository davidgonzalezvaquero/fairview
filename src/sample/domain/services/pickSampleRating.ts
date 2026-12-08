import type { RandomSource } from '../../../assignment/domain/ports';
import type { Rating } from '../../../shared/types';
import {
  RATING_WEIGHTS_WITHOUT_EVIDENCE,
  RATING_WEIGHTS_WITH_EVIDENCE,
} from '../sampleConstants';

/**
 * Made-up rating for a sample answer. Only a person with evidence can get 1 or 5, so every
 * 1 or 5 can carry evidence (AGENTS.md section 7). Only the random source decides: never
 * ids, scores or signals (D-03).
 */
export const pickSampleRating = (hasEvidence: boolean, random: RandomSource): Rating => {
  const weights = hasEvidence ? RATING_WEIGHTS_WITH_EVIDENCE : RATING_WEIGHTS_WITHOUT_EVIDENCE;
  const total = weights.reduce((sum, item) => sum + item.weight, 0);
  let draw = random.nextInt(total);
  for (const item of weights) {
    if (draw < item.weight) return item.rating;
    draw -= item.weight;
  }
  return (weights[weights.length - 1] as (typeof weights)[number]).rating;
};
