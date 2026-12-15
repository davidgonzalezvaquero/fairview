import type {
  CollaborationSignalsGateway,
  FindCollaboratorsInput,
} from '../../../assignment/domain/ports';
import type { CollaborationSignal } from '../../../assignment/domain/entities';

/**
 * Wraps the signals gateway so that each reviewed person is read ONCE against every candidate of
 * the set, however many times `assignPeers` runs (once per distinct set of participants, plan
 * 14.4). Each run is served by filtering `candidateIds` in memory, so the cost in Teamwork Graph
 * does not grow with the number of sets and the answer does not depend on which run arrives
 * first. The first call fixes the period of each read.
 */
export const createSignalsSnapshot = (
  gateway: CollaborationSignalsGateway,
  allCandidateIds: readonly string[],
): CollaborationSignalsGateway => {
  const reads = new Map<string, Promise<readonly CollaborationSignal[]>>();
  return {
    findCollaborators: async (input: FindCollaboratorsInput) => {
      let read = reads.get(input.revieweeId);
      if (!read) {
        read = gateway.findCollaborators({ ...input, candidateIds: allCandidateIds });
        reads.set(input.revieweeId, read);
      }
      const wanted = new Set(input.candidateIds);
      return (await read).filter(
        (signal) => wanted.has(signal.accountId) && signal.accountId !== input.revieweeId,
      );
    },
  };
};
