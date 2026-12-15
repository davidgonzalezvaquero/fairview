import { SAMPLE_MAX_PEOPLE, SAMPLE_MIN_TEAM_SIZE } from '../sampleConstants';

export interface SamplePerson {
  readonly accountId: string;
  /** The ONE team of the person in every review of the set. */
  readonly teamId: string;
}

/**
 * The people of a set (D-07): from the chosen teams plus the loader, at most `SAMPLE_MAX_PEOPLE`
 * (provisional) in total. Every team keeps at least `SAMPLE_MIN_TEAM_SIZE` people; the rest of
 * the room is shared out one person per team in turn, by `accountId`, so the same teams always
 * give the same people. The loader of a team stays in it; a loader who is in none of the teams
 * joins the FIRST chosen team on top of the minimum and takes one place of the cap, unless the
 * minimums alone fill it (5 teams of 4 plus the loader are 21). Nothing is shown to anyone: the
 * set is only smaller than the teams.
 */
export const selectSamplePeople = (
  teams: readonly { readonly id: string; readonly accountIds: readonly string[] }[],
  actorAccountId: string,
): readonly SamplePerson[] => {
  const loaderIsOutside = !teams.some((team) => team.accountIds.includes(actorAccountId));
  const room = Math.max(
    SAMPLE_MAX_PEOPLE - (loaderIsOutside ? 1 : 0),
    SAMPLE_MIN_TEAM_SIZE * teams.length,
  );

  // The loader first in their team, then the others by accountId.
  const queues = teams.map((team) =>
    [...new Set(team.accountIds)]
      .sort((left, right) => left.localeCompare(right))
      .sort((left, right) => Number(right === actorAccountId) - Number(left === actorAccountId)),
  );
  const taken = queues.map((queue) => Math.min(SAMPLE_MIN_TEAM_SIZE, queue.length));
  let total = taken.reduce((sum, count) => sum + count, 0);
  let progressed = true;
  while (total < room && progressed) {
    progressed = false;
    queues.forEach((queue, index) => {
      if (total < room && (taken[index] as number) < queue.length) {
        taken[index] = (taken[index] as number) + 1;
        total += 1;
        progressed = true;
      }
    });
  }

  const people = teams.flatMap((team, index) =>
    (queues[index] as readonly string[])
      .slice(0, taken[index])
      .map((accountId): SamplePerson => ({ accountId, teamId: team.id })),
  );
  const first = teams[0];
  return loaderIsOutside && first
    ? [{ accountId: actorAccountId, teamId: first.id }, ...people]
    : people;
};
