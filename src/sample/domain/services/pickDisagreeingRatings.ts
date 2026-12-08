import type { RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import type { Rating } from '../../../shared/types';

/**
 * The 3 peer ratings of ONE reviewed person on ONE question when the peers disagree
 * (story PEERS_DISAGREE): one low, one 3 and one high, in random order. With evidence the
 * extremes are 1 to 2 and 4 to 5 (a 1 or a 5 then carries evidence, as everywhere); without it,
 * 2, 3 and 4 (user decision, 2026-12-08). It takes no reviewer: the set of ratings is the same
 * whoever the reviewers are, and the order comes only from the random source (D-03).
 */
export const pickDisagreeingRatings = (
  hasEvidence: boolean,
  random: RandomSource,
): readonly [Rating, Rating, Rating] => {
  const low = (hasEvidence ? 1 + random.nextInt(2) : 2) as Rating;
  const high = (hasEvidence ? 4 + random.nextInt(2) : 4) as Rating;
  const [first, second, third] = shuffleItems<Rating>([low, 3, high], random);
  return [first as Rating, second as Rating, third as Rating];
};
