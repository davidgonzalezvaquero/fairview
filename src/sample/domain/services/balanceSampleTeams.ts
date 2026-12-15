import { MIN_PEOPLE } from '../../../insight/domain/thresholds';
import type { TeamMemberEntry } from '../../../participant/domain/ports';

/**
 * Sample data only (DECISIONS.md, 2026-12-15): puts every person in ONE chosen team so that every
 * kept team has at least `MIN_PEOPLE` people. A team with 1 or 2 people is always hidden in
 * Insights, so its row would be empty in every review. People often belong to several teams, so
 * the plain one-team rule of real reviews (`assignMembersToTeams`) can leave most teams short.
 *
 * Every subset of the chosen teams is tried (at most 31 for 5 teams). A subset works when each of
 * its teams can get `MIN_PEOPLE` different members of its own (a bipartite matching). The best one
 * keeps the most teams, then uses the most people, then keeps the teams chosen first. Its other
 * members go to the smallest of their kept teams. People only in left-out teams are not used.
 *
 * Returns the people of each kept team, by team id, in the order of `teamIds`; empty when no team
 * can reach `MIN_PEOPLE`.
 */
export const balanceSampleTeams = (
  members: readonly TeamMemberEntry[],
  teamIds: readonly string[],
): ReadonlyMap<string, readonly string[]> => {
  const chosen = [...new Set(teamIds)];
  const teamsOf = new Map<string, Set<string>>();
  for (const { accountId, teamId } of members) {
    if (!chosen.includes(teamId)) continue;
    teamsOf.set(accountId, (teamsOf.get(accountId) ?? new Set<string>()).add(teamId));
  }
  const people = [...teamsOf.keys()].sort((left, right) => left.localeCompare(right));

  let best: { readonly kept: readonly string[]; readonly teamOf: Map<string, string> } | undefined;
  let bestScore: readonly number[] = [];
  for (let mask = 1; mask < 1 << chosen.length; mask += 1) {
    const kept = chosen.filter((_, index) => (mask >> index) & 1);
    const teamOf = seat(kept, people, teamsOf);
    if (!teamOf) continue;
    // Bits of the teams chosen first weigh the most.
    const order = chosen.reduce(
      (sum, _, index) => sum + (((mask >> index) & 1) << (chosen.length - 1 - index)),
      0,
    );
    const score = [kept.length, teamOf.size, order];
    if (!best || isGreater(score, bestScore)) {
      best = { kept, teamOf };
      bestScore = score;
    }
  }
  if (!best) return new Map();

  const { kept, teamOf } = best;
  return new Map(
    kept.map((teamId) => [
      teamId,
      people.filter((accountId) => teamOf.get(accountId) === teamId),
    ]),
  );
};

const isGreater = (left: readonly number[], right: readonly number[]): boolean => {
  for (let index = 0; index < left.length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return false;
};

/**
 * Gives each kept team `MIN_PEOPLE` different members (augmenting paths), then every other member
 * of a kept team to the smallest of their kept teams. Undefined when some team cannot get them.
 */
const seat = (
  kept: readonly string[],
  people: readonly string[],
  teamsOf: ReadonlyMap<string, ReadonlySet<string>>,
): Map<string, string> | undefined => {
  const slots = kept.flatMap((teamId) => Array<string>(MIN_PEOPLE).fill(teamId));
  const slotOf = new Map<string, number>();
  const assign = (slot: number, seen: Set<string>): boolean => {
    const teamId = slots[slot] as string;
    for (const accountId of people) {
      if (seen.has(accountId) || !teamsOf.get(accountId)?.has(teamId)) continue;
      seen.add(accountId);
      const current = slotOf.get(accountId);
      if (current === undefined || assign(current, seen)) {
        slotOf.set(accountId, slot);
        return true;
      }
    }
    return false;
  };
  for (let slot = 0; slot < slots.length; slot += 1) {
    if (!assign(slot, new Set())) return undefined;
  }

  const teamOf = new Map([...slotOf].map(([accountId, slot]) => [accountId, slots[slot] as string]));
  const sizes = new Map(kept.map((teamId) => [teamId, MIN_PEOPLE]));
  for (const accountId of people) {
    if (teamOf.has(accountId)) continue;
    const options = kept.filter((teamId) => teamsOf.get(accountId)?.has(teamId));
    const target = options.reduce<string | undefined>(
      (smallest, teamId) =>
        smallest === undefined || (sizes.get(teamId) ?? 0) < (sizes.get(smallest) ?? 0)
          ? teamId
          : smallest,
      undefined,
    );
    if (target === undefined) continue;
    teamOf.set(accountId, target);
    sizes.set(target, (sizes.get(target) ?? 0) + 1);
  }
  return teamOf;
};
