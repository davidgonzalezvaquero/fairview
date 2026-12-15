import { MIN_PEOPLE } from '../../../insight/domain/thresholds';
import type { TeamMemberEntry } from '../../../participant/domain/ports';

/**
 * Sample data only (DECISIONS.md, 2026-12-15): a team with 1 or 2 people is always hidden in
 * Insights (fewer than `MIN_PEOPLE`), so its row would be empty in every review. Starting from
 * `assignMembersToTeams`, people who also belong to a short team move into it from a team that
 * can spare them. A team that still cannot reach `MIN_PEOPLE` is left out: its shared people go to
 * another of their chosen teams and the people who are only in it are not used. Real reviews keep
 * `assignMembersToTeams` as it is.
 *
 * Returns the people of each kept team, by team id, in the order of `teamIds`.
 */
export const balanceSampleTeams = (
  placed: readonly TeamMemberEntry[],
  members: readonly TeamMemberEntry[],
  teamIds: readonly string[],
): ReadonlyMap<string, readonly string[]> => {
  const chosen = new Set(teamIds);
  const teamsOf = new Map<string, Set<string>>();
  for (const { accountId, teamId } of members) {
    if (!chosen.has(teamId)) continue;
    teamsOf.set(accountId, (teamsOf.get(accountId) ?? new Set<string>()).add(teamId));
  }
  const teamOf = new Map(placed.map((entry) => [entry.accountId, entry.teamId]));
  const dropped = new Set<string>();

  const peopleIn = (teamId: string): string[] =>
    [...teamOf].filter(([, team]) => team === teamId).map(([accountId]) => accountId);
  const sizeOf = (teamId: string): number => peopleIn(teamId).length;
  const isShort = (teamId: string): boolean => {
    const size = sizeOf(teamId);
    return size > 0 && size < MIN_PEOPLE;
  };
  const live = (): string[] => teamIds.filter((id) => !dropped.has(id));

  // Fill a short team from teams that keep MIN_PEOPLE after giving one person away.
  const fill = (teamId: string): void => {
    const candidates = [...teamOf.keys()]
      .filter((accountId) => {
        const current = teamOf.get(accountId) as string;
        return current !== teamId && teamsOf.get(accountId)?.has(teamId) === true;
      })
      .sort();
    for (const accountId of candidates) {
      if (sizeOf(teamId) >= MIN_PEOPLE) return;
      if (sizeOf(teamOf.get(accountId) as string) > MIN_PEOPLE) teamOf.set(accountId, teamId);
    }
  };

  // Each pass leaves out one team, so the loop ends.
  for (;;) {
    for (const teamId of live()) if (isShort(teamId)) fill(teamId);
    const short = live().filter(isShort);
    if (short.length === 0) break;
    // Leave out the shortest team (the last chosen on a tie).
    const leaving = short.reduce((worst, id) => (sizeOf(id) <= sizeOf(worst) ? id : worst));
    dropped.add(leaving);
    for (const accountId of peopleIn(leaving).sort()) {
      const options = live().filter((id) => teamsOf.get(accountId)?.has(id));
      if (options.length === 0) {
        teamOf.delete(accountId);
        continue;
      }
      // Prefer the fullest short team this person helps reach MIN_PEOPLE, else the smallest.
      const target = [...options].sort(
        (left, right) =>
          Number(isShort(right)) - Number(isShort(left)) ||
          (isShort(left) ? sizeOf(right) - sizeOf(left) : sizeOf(left) - sizeOf(right)),
      )[0] as string;
      teamOf.set(accountId, target);
    }
  }

  return new Map(
    live()
      .map((teamId) => [teamId, peopleIn(teamId).sort()] as const)
      .filter(([, people]) => people.length > 0),
  );
};
