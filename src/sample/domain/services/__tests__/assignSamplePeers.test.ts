import type { CollaborationSignalsGateway } from '../../../../assignment/domain/ports';
import type { CollaborationSignal } from '../../../../assignment/domain/entities';
import type { Participant } from '../../../../shared/types';
import { assignSamplePeers, participantSetKey } from '../assignSamplePeers';
import { createSignalsSnapshot } from '../createSignalsSnapshot';
import { lcg, sequentialIds } from '../__fixtures__/sampleFakes';

const period = { periodFrom: '2027-01-01', periodTo: '2027-04-01' };

const participants = (teams: Record<string, number>): readonly Participant[] =>
  Object.entries(teams).flatMap(([teamId, count]) =>
    Array.from({ length: count }, (_, i) => ({
      reviewId: 'r',
      accountId: `${teamId}${i}`,
      teamId,
    })),
  );

const signal = (accountId: string): CollaborationSignal => ({
  accountId,
  workItemsShared: 2,
  commentsCrossed: 0,
  pagesCoedited: 0,
  goalsShared: 0,
});

describe('createSignalsSnapshot', () => {
  it('reads each reviewed person once against every candidate and serves each run by filtering', async () => {
    const calls: { revieweeId: string; candidateIds: readonly string[] }[] = [];
    const gateway: CollaborationSignalsGateway = {
      findCollaborators: async (input) => {
        calls.push({ revieweeId: input.revieweeId, candidateIds: input.candidateIds });
        return ['b', 'c', 'd'].map(signal);
      },
    };
    const snapshot = createSignalsSnapshot(gateway, ['a', 'b', 'c', 'd']);
    const input = { ...period, revieweeId: 'a' };
    const all = await snapshot.findCollaborators({ ...input, candidateIds: ['a', 'b', 'c', 'd'] });
    const subset = await snapshot.findCollaborators({ ...input, candidateIds: ['a', 'c'] });
    expect(all.map((s) => s.accountId)).toEqual(['b', 'c', 'd']);
    expect(subset.map((s) => s.accountId)).toEqual(['c']);
    expect(calls).toEqual([{ revieweeId: 'a', candidateIds: ['a', 'b', 'c', 'd'] }]);
  });

  it('never returns the reviewed person as their own collaborator', async () => {
    const gateway: CollaborationSignalsGateway = {
      findCollaborators: async () => ['a', 'b'].map(signal),
    };
    const snapshot = createSignalsSnapshot(gateway, ['a', 'b']);
    const result = await snapshot.findCollaborators({
      ...period,
      revieweeId: 'a',
      candidateIds: ['a', 'b'],
    });
    expect(result.map((s) => s.accountId)).toEqual(['b']);
  });
});

describe('assignSamplePeers', () => {
  const everyone = participants({ a: 6, b: 6 });
  const withoutLate = everyone.filter((p) => p.accountId !== 'a5');
  const withoutAnyLate = withoutLate.filter((p) => p.accountId !== 'b5');

  const run = async () => {
    const findCollaborators = jest.fn(async () => [] as CollaborationSignal[]);
    const sets = [everyone, withoutLate, withoutAnyLate].map((set) => ({
      key: participantSetKey(set),
      participants: set,
    }));
    const result = await assignSamplePeers(sets, period, {
      collaborators: { findCollaborators },
      ids: sequentialIds(),
      random: lcg(4),
    });
    return { result, findCollaborators };
  };

  it('runs once per distinct set and reads the signals once per person for all the sets', async () => {
    const { result, findCollaborators } = await run();
    expect(result.size).toBe(3);
    expect(findCollaborators).toHaveBeenCalledTimes(12);
  });

  it('every person present in a set has 3 peers, who are present in the same set, in every set', async () => {
    const { result } = await run();
    for (const [key, assignments] of result) {
      const present = new Set(key.split('|'));
      for (const accountId of present) {
        const peers = assignments.filter((a) => a.revieweeId === accountId && a.type === 'PEER');
        expect(peers).toHaveLength(3);
        expect(peers.every((p) => present.has(p.reviewerId))).toBe(true);
      }
      expect(assignments.filter((a) => a.type === 'SELF')).toHaveLength(present.size);
      const load = new Map<string, number>();
      for (const peer of assignments.filter((a) => a.type === 'PEER')) {
        load.set(peer.reviewerId, (load.get(peer.reviewerId) ?? 0) + 1);
      }
      expect(Math.max(...load.values())).toBeLessThanOrEqual(3);
    }
  });

  it('a person absent from a set is nobody’s peer or reviewee there', async () => {
    const { result } = await run();
    const assignments = result.get(participantSetKey(withoutLate)) ?? [];
    expect(assignments.some((a) => a.revieweeId === 'a5' || a.reviewerId === 'a5')).toBe(false);
  });

  it('set keys do not depend on the order of the participants', () => {
    expect(participantSetKey([...everyone].reverse())).toBe(participantSetKey(everyone));
  });
});
