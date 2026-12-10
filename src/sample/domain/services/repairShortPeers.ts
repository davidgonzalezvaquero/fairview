import type { IdProvider } from '../../../assignment/domain/ports';
import type { Assignment, Participant } from '../../../shared/types';

const PEER_LIMIT = 3;
const SAME_TEAM = 'Same team';
const SAME_REVIEW = 'Same review';

/**
 * `assignPeers` is greedy: when the capacity (3 reviews per reviewer) is as large as the demand,
 * the last person can be left with 2 peers, and then their ratings would be hidden (3 of 3 rule).
 * For the sample data every person must keep 3 peers, so this tops them up, team mates first and,
 * when the team is too small (people can share teams, D-07 point 15), the rest of the review
 * (never themselves nor their manager, no repeated pair, load limit 3):
 * 1. a reviewer with free capacity who does not review them yet; or else
 * 2. a swap: a reviewer `Y` of `T` starts reviewing the short person `S`, and `S`
 *    takes over `T` (the loads of `Y` and `S` stay within the limit and nobody loses a peer).
 * Pairs and reasons that are not touched stay as they were. A person who cannot be topped up
 * stays short (the caller counts them). Never one lookup per row in SQL: it is all in memory.
 */
export const repairShortPeers = (
  assignments: readonly Assignment[],
  participants: readonly Participant[],
  ids: IdProvider,
): readonly Assignment[] => {
  const teamOf = new Map(participants.map((p) => [p.accountId, p.teamId]));
  let peers = assignments.filter((a) => a.type === 'PEER');
  const others = assignments.filter((a) => a.type !== 'PEER');
  const reviewOf = (from: string, to: string): Assignment | undefined =>
    peers.find((a) => a.reviewerId === from && a.revieweeId === to);
  const add = (reviewerId: string, revieweeId: string, sameTeam: boolean): Assignment => ({
    id: ids.newId(),
    reviewId: peers[0]?.reviewId ?? others[0]?.reviewId ?? '',
    revieweeId,
    reviewerId,
    type: 'PEER',
    peerLabel: 'C',
    collaborationScore: 0,
    reason: sameTeam ? SAME_TEAM : SAME_REVIEW,
    status: 'NOT_STARTED',
  });
  const count = (key: 'revieweeId' | 'reviewerId', accountId: string): number =>
    peers.filter((a) => a[key] === accountId).length;

  const managerOf = new Map(participants.map((p) => [p.accountId, p.managerAccountId]));

  for (let guard = 0; guard < participants.length * PEER_LIMIT; guard += 1) {
    const short = participants.find((p) => count('revieweeId', p.accountId) < PEER_LIMIT);
    if (!short) break;
    const mine = short.accountId;
    // Team mates first; when the team is too small, the rest of the review (never the manager).
    const candidates = participants.filter(
      (p) => p.accountId !== mine && p.accountId !== short.managerAccountId,
    );
    const mates = candidates.filter((p) => p.teamId === short.teamId);
    const rest = candidates.filter((p) => p.teamId !== short.teamId);

    const isFree = (p: Participant): boolean =>
      count('reviewerId', p.accountId) < PEER_LIMIT && !reviewOf(p.accountId, mine);
    const canSwap = (a: Assignment, sameTeamOnly: boolean): boolean =>
      a.revieweeId !== mine &&
      a.reviewerId !== mine &&
      (!sameTeamOnly ||
        (teamOf.get(a.revieweeId) === short.teamId && teamOf.get(a.reviewerId) === short.teamId)) &&
      managerOf.get(a.revieweeId) !== mine &&
      a.reviewerId !== short.managerAccountId &&
      !reviewOf(a.reviewerId, mine) &&
      !reviewOf(mine, a.revieweeId) &&
      count('reviewerId', mine) < PEER_LIMIT;
    // Order: a free team mate, a swap inside the team, a free person of the review, any swap.
    const freeMate = mates.find(isFree);
    const teamSwap = freeMate ? undefined : peers.find((a) => canSwap(a, true));
    const freeOther = freeMate || teamSwap ? undefined : rest.find(isFree);
    const swap =
      freeMate || teamSwap || freeOther ? teamSwap : peers.find((a) => canSwap(a, false));
    const free = freeMate ?? freeOther;
    if (free) {
      peers = [...peers, add(free.accountId, mine, free.teamId === short.teamId)];
      continue;
    }
    if (!swap) break;
    peers = [
      ...peers.filter((a) => a !== swap),
      add(swap.reviewerId, mine, teamOf.get(swap.reviewerId) === short.teamId),
      add(mine, swap.revieweeId, teamOf.get(swap.revieweeId) === short.teamId),
    ];
  }
  return [...others, ...peers];
};
