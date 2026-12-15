import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  CollaborationSignalsGateway,
  IdProvider,
  RandomSource,
} from '../../../assignment/domain/ports';
import type { Assignment, IsoDateTime, Participant } from '../../../shared/types';
import { createSignalsSnapshot } from './createSignalsSnapshot';
import { repairShortPeers } from './repairShortPeers';

export interface SamplePeerSet {
  /** Whoever uses the same key shares the set (`participantSetKey`). */
  readonly key: string;
  readonly participants: readonly Participant[];
}

/** Identifies a set of participants regardless of the review: the sorted `accountId` list. */
export const participantSetKey = (
  participants: readonly { readonly accountId: string }[],
): string =>
  participants
    .map((participant) => participant.accountId)
    .sort((left, right) => left.localeCompare(right))
    .join('|');

/** Present people who do not have 3 peers: a number only (D-03: never who). */
export const countPeopleWithoutThreePeers = (assignments: readonly Assignment[]): number => {
  const peers = new Map<string, number>();
  for (const assignment of assignments) {
    const current = peers.get(assignment.revieweeId) ?? 0;
    peers.set(assignment.revieweeId, assignment.type === 'PEER' ? current + 1 : current);
  }
  return [...peers.values()].filter((count) => count < 3).length;
};

/**
 * Runs `assignPeers` (and tops up whoever is short, `repairShortPeers`) once per DISTINCT set of participants (with new joiners and the reviews without the first team: all, without
 * the later ones, without any), so that whoever is absent from an old review is not anybody's peer
 * there and every person present keeps 3 peers. Signals are read once per person for all the sets
 * (`createSignalsSnapshot`). Result: the assignments of each set by its key, with ids of their own.
 */
export const assignSamplePeers = async (
  sets: readonly SamplePeerSet[],
  period: { readonly periodFrom: IsoDateTime; readonly periodTo: IsoDateTime },
  dependencies: {
    readonly collaborators: CollaborationSignalsGateway;
    readonly ids: IdProvider;
    readonly random: RandomSource;
  },
): Promise<ReadonlyMap<string, readonly Assignment[]>> => {
  const everyone = [
    ...new Set(sets.flatMap((set) => set.participants.map((participant) => participant.accountId))),
  ];
  const collaborators = createSignalsSnapshot(dependencies.collaborators, everyone);
  const results = await Promise.all(
    sets.map(async (set) => {
      const assigned = await assignPeers(
        { reviewId: set.key, ...period, participants: set.participants },
        { collaborators, ids: dependencies.ids, random: dependencies.random },
      );
      // assignPeers is greedy and can leave someone with 2 peers: top them up (see repairShortPeers).
      const repaired = repairShortPeers(assigned, set.participants, dependencies.ids);
      return [set.key, repaired] as const;
    }),
  );
  return new Map(results);
};
