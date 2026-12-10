import type { ReviewCompetencyFacts, ReviewInsightsView } from '../entities';
import { differenceOf } from './calculateScores';

const MIN_COMPETENCIES = 2;

/**
 * Self and peer averages per competency of ONE review, as facts for the LLM. Only competencies
 * with both averages count; with fewer than 2 there is nothing to compare (D-03).
 */
export const buildReviewCompetencyFacts = (
  view: ReviewInsightsView,
): ReviewCompetencyFacts | undefined => {
  const competencies = (view.competencies ?? []).flatMap((pair) => {
    const gap = differenceOf(pair.selfAverage, pair.peersAverage);
    return pair.selfAverage === null || pair.peersAverage === null || gap === null
      ? []
      : [{ name: pair.title, self: pair.selfAverage, peers: pair.peersAverage, gap }];
  });
  if (competencies.length < MIN_COMPETENCIES) return undefined;

  // Stable sort: ties keep the question order, and the smallest is never the largest.
  const bySize = [...competencies].sort((left, right) => Math.abs(right.gap) - Math.abs(left.gap));
  const biggest = bySize[0];
  const closest = bySize[bySize.length - 1];
  if (!biggest || !closest) return undefined;
  return { competencies, biggestGap: biggest.name, closestGap: closest.name };
};
