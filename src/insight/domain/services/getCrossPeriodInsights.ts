import { ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { CrossPeriodInsightsView } from '../entities';
import { aggregateAcrossReviews } from './aggregateAcrossReviews';
import {
  loadCrossPeriodContext,
  type CrossPeriodDependencies,
  type CrossPeriodInput,
} from './loadCrossPeriodContext';

/** Comparison between the CLOSED reviews the viewer may see (D-18). */
export const getCrossPeriodInsights = async (
  input: CrossPeriodInput,
  deps: CrossPeriodDependencies,
): Promise<Result<CrossPeriodInsightsView>> => {
  const loaded = await loadCrossPeriodContext(input, deps);
  if (!loaded.ok) return loaded;
  const { slices, teams, teamNames, notEnoughReviews } = loaded.value;
  const { range, teamId } = input;
  return ok({
    filters: { selected: { range, teamId }, teams },
    notEnoughReviews,
    ...aggregateAcrossReviews({
      slices,
      teamNames,
      teamId,
      viewerId: input.viewer.actorAccountId,
      compareTeam: !input.viewer.isHrAdmin || teamId !== undefined,
    }),
  });
};
