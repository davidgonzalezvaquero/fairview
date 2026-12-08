import { SAMPLE_MAX_PEOPLE } from '../sampleConstants';

/**
 * The people of a set: the team plus the loader, at most `SAMPLE_MAX_PEOPLE` (provisional,
 * D-07). Over the cap, the loader stays (if they are in the team or not) and the rest are the
 * first by `accountId`, so the same team always gives the same people. Nothing is shown to
 * anyone: the set is only smaller than the team.
 */
export const selectSamplePeople = (
  teamAccountIds: readonly string[],
  actorAccountId: string,
): readonly string[] => {
  const others = [...new Set(teamAccountIds)]
    .filter((accountId) => accountId !== actorAccountId)
    .sort((left, right) => left.localeCompare(right));
  return [actorAccountId, ...others.slice(0, SAMPLE_MAX_PEOPLE - 1)];
};
