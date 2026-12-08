import type { IdProvider } from '../../../assignment/domain/ports';
import type { Assignment, Participant } from '../../../shared/types';

const PEER_LIMIT = 3;
const SAME_TEAM = 'Same team';

/**
 * `assignPeers` is greedy: when the capacity (3 reviews per reviewer) is as large as the demand,
 * the last person can be left with 2 peers, and then their ratings would be hidden (3 of 3 rule).
 * For the sample data every person must keep 3 peers, so this tops them up, only inside their team:
 * 1. a reviewer of the team with free capacity who does not review them yet; or else
 * 2. a swap: a reviewer `Y` of a teammate `T` starts reviewing the short person `S`, and `S`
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
  const add = (reviewerId: string, revieweeId: string): Assignment => ({
    id: ids.newId(),
    reviewId: peers[0]?.reviewId ?? others[0]?.reviewId ?? '',
    revieweeId,
    reviewerId,
    type: 'PEER',
    peerLabel: 'C',
    collaborationScore: 0,
    reason: SAME_TEAM,
    status: 'NOT_STARTED',
  });
  const count = (key: 'revieweeId' | 'reviewerId', accountId: string): number =>
    peers.filter((a) => a[key] === accountId).length;

  for (let guard = 0; guard < participants.length * PEER_LIMIT; guard += 1) {
    const short = participants.find((p) => count('revieweeId', p.accountId) < PEER_LIMIT);
    if (!short) break;
    const mine = short.accountId;
    const mates = participants.filter((p) => p.teamId === short.teamId && p.accountId !== mine);

    const free = mates.find(
      (p) => count('reviewerId', p.accountId) < PEER_LIMIT && !reviewOf(p.accountId, mine),
    );
    if (free) {
      peers = [...peers, add(free.accountId, mine)];
      continue;
    }

    const swap = peers.find(
      (a) =>
        a.revieweeId !== mine &&
        a.reviewerId !== mine &&
        teamOf.get(a.revieweeId) === short.teamId &&
        teamOf.get(a.reviewerId) === short.teamId &&
        !reviewOf(a.reviewerId, mine) &&
        !reviewOf(mine, a.revieweeId) &&
        count('reviewerId', mine) < PEER_LIMIT,
    );
    if (!swap) break;
    peers = [
      ...peers.filter((a) => a !== swap),
      add(swap.reviewerId, mine),
      add(mine, swap.revieweeId),
    ];
  }
  return [...others, ...peers];
};
