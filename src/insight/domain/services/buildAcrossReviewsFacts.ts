import type { AcrossReviewsFacts, CrossPeriodInsightsView } from '../entities';
import { buildTrendFacts } from './buildTrendFacts';

const bySeries = (view: CrossPeriodInsightsView) => view.reviews.map((r) => r.periodLabel);

/**
 * The aggregated figures the viewer already sees, as facts for the LLM: period labels,
 * competency names, averages, changes and counts. No person, team, comment or id (D-03).
 * Returns undefined when no series is left, so the LLM is not called.
 */
export const buildAcrossReviewsFacts = (
  view: CrossPeriodInsightsView,
): AcrossReviewsFacts | undefined => {
  const { kpis } = view;
  if (view.notEnoughReviews || view.reviews.length < 2 || !kpis) return undefined;
  const periods = bySeries(view);

  const gap = buildTrendFacts(periods, kpis.selfPeersGap.history, 'GAP');
  const last = gap?.values[gap.values.length - 1];
  const before = gap?.values[gap.values.length - 2];
  const changes = view.competencies.flatMap((row) =>
    row.change === null ? [] : [{ name: row.competency, change: row.change }],
  );

  const facts: AcrossReviewsFacts = {
    peerAverage: buildTrendFacts(periods, kpis.peerAverage.history, 'RATING'),
    ratingsWithEvidence: buildTrendFacts(periods, view.evidenceByReview, 'PERCENT'),
    completion: buildTrendFacts(periods, kpis.completion.history, 'PERCENT'),
    selfPeersGap:
      gap && last !== undefined && before !== undefined
        ? { ...gap, closing: Math.abs(last) < Math.abs(before) }
        : undefined,
    competencies:
      changes.length === 0
        ? undefined
        : {
            total: changes.length,
            up: changes.filter(({ change }) => change > 0).length,
            flat: changes.filter(({ change }) => change === 0).length,
            down: changes
              .filter(({ change }) => change < 0)
              .map(({ name }) => name)
              .sort((left, right) => left.localeCompare(right)),
          },
  };
  // Keys without a series are left out, so the cache key and the prompt only see real figures.
  const present = Object.fromEntries(
    Object.entries(facts).filter(([, value]) => value !== undefined),
  ) as AcrossReviewsFacts;
  return Object.keys(present).length === 0 ? undefined : present;
};
