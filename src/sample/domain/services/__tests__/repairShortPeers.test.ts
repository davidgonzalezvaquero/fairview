import type { Assignment, Participant } from '../../../../shared/types';
import { assignSamplePeers } from '../assignSamplePeers';
import { countPeopleWithoutThreePeers } from '../assignSamplePeers';
import { repairShortPeers } from '../repairShortPeers';
import { lcg, sequentialIds } from '../__fixtures__/sampleFakes';

const participants = (teams: Record<string, number>): readonly Participant[] =>
  Object.entries(teams).flatMap(([teamId, count]) =>
    Array.from({ length: count }, (_, i) => ({
      reviewId: 'r',
      accountId: `${teamId}${i}`,
      teamId,
    })),
  );

describe('repairShortPeers (every person keeps 3 peers, D-07 / D-03)', () => {
  const sizes = [4, 5, 6, 7, 8, 9, 10, 11, 12];

  it.each(sizes)(
    'a team of %i people ends with 3 peers each, within the limit and inside the team',
    async (size) => {
      for (const seed of [1, 2, 3]) {
        const set = participants({ a: size });
        const result = await assignSamplePeers(
          [{ key: 'k', participants: set }],
          { periodFrom: '2027-01-01', periodTo: '2027-04-01' },
          {
            collaborators: { findCollaborators: async () => [] },
            ids: sequentialIds(),
            random: lcg(seed),
          },
        );
        const assignments = result.get('k') ?? [];
        expect(countPeopleWithoutThreePeers(assignments)).toBe(0);
        const peers = assignments.filter((a) => a.type === 'PEER');
        for (const person of set) {
          expect(peers.filter((a) => a.revieweeId === person.accountId)).toHaveLength(3);
          // Only 3 reviews per reviewer, no self peer, no repeated pair.
          expect(peers.filter((a) => a.reviewerId === person.accountId).length).toBeLessThanOrEqual(
            3,
          );
        }
        expect(peers.every((a) => a.reviewerId !== a.revieweeId)).toBe(true);
        expect(new Set(peers.map((a) => `${a.reviewerId}>${a.revieweeId}`)).size).toBe(
          peers.length,
        );
        expect(new Set(assignments.map((a) => a.id)).size).toBe(assignments.length);
      }
    },
  );

  it('two teams of 6 and 6 give 3 peers to everyone, each peer from the same team', async () => {
    const set = participants({ a: 6, b: 6 });
    const result = await assignSamplePeers(
      [{ key: 'k', participants: set }],
      { periodFrom: '2027-01-01', periodTo: '2027-04-01' },
      {
        collaborators: { findCollaborators: async () => [] },
        ids: sequentialIds(),
        random: lcg(8),
      },
    );
    const assignments = result.get('k') ?? [];
    expect(countPeopleWithoutThreePeers(assignments)).toBe(0);
    for (const peer of assignments.filter((a) => a.type === 'PEER')) {
      expect(peer.reviewerId[0]).toBe(peer.revieweeId[0]);
    }
  });

  it.each([
    [{ a: 1, b: 3 }],
    [{ a: 2, b: 2 }],
    [{ a: 1, b: 1, c: 1, d: 1 }],
    [{ a: 3, b: 3, c: 2 }],
    [{ a: 5, b: 1, c: 1 }],
  ])(
    'teams %j with fewer than 4 people each: everyone still gets 3 peers (whole-review fallback)',
    async (teams) => {
      for (const seed of [1, 2, 3]) {
        const set = participants(teams);
        const result = await assignSamplePeers(
          [{ key: 'k', participants: set }],
          { periodFrom: '2027-01-01', periodTo: '2027-04-01' },
          {
            collaborators: { findCollaborators: async () => [] },
            ids: sequentialIds(),
            random: lcg(seed),
          },
        );
        const assignments = result.get('k') ?? [];
        expect(countPeopleWithoutThreePeers(assignments)).toBe(0);
        const peers = assignments.filter((a) => a.type === 'PEER');
        for (const person of set) {
          expect(peers.filter((a) => a.revieweeId === person.accountId)).toHaveLength(3);
          expect(peers.filter((a) => a.reviewerId === person.accountId).length).toBeLessThanOrEqual(
            3,
          );
        }
        expect(peers.every((a) => a.reviewerId !== a.revieweeId)).toBe(true);
        expect(new Set(peers.map((a) => `${a.reviewerId}>${a.revieweeId}`)).size).toBe(
          peers.length,
        );
      }
    },
  );

  it('never makes a manager a peer of their report when topping up', () => {
    const set: Participant[] = [
      { reviewId: 'r', accountId: 'a0', teamId: 'a', managerAccountId: 'b0' },
      { reviewId: 'r', accountId: 'b0', teamId: 'b' },
      { reviewId: 'r', accountId: 'b1', teamId: 'b' },
      { reviewId: 'r', accountId: 'b2', teamId: 'b' },
      { reviewId: 'r', accountId: 'b3', teamId: 'b' },
    ];
    const result = repairShortPeers([], set, sequentialIds());
    expect(result.some((a) => a.revieweeId === 'a0' && a.reviewerId === 'b0')).toBe(false);
  });

  it('leaves complete assignments as they are', () => {
    const set = participants({ a: 4 });
    const ids = sequentialIds();
    const full = set.flatMap((reviewee) =>
      set
        .filter((reviewer) => reviewer.accountId !== reviewee.accountId)
        .map((reviewer) => ({
          id: ids.newId(),
          reviewId: 'r',
          revieweeId: reviewee.accountId,
          reviewerId: reviewer.accountId,
          type: 'PEER' as const,
          status: 'NOT_STARTED' as const,
        })),
    );
    expect(repairShortPeers(full, set, ids)).toEqual(full);
  });

  it('relays through a free reviewer who already reviews the short person, when no swap fits', () => {
    // a has 2 peers and reviews 3; the only free reviewer, b, already reviews a.
    const set = ['a', 'b', 'c', 'd', 'e'].map((accountId): Participant => ({
      reviewId: 'r',
      accountId,
      teamId: 't',
    }));
    const pairs = [
      'ab',
      'ac',
      'ad',
      'ba',
      'be',
      'ca',
      'cd',
      'ce',
      'db',
      'dc',
      'de',
      'eb',
      'ec',
      'ed',
    ];
    const ids = sequentialIds();
    const start = pairs.map(([reviewerId, revieweeId]): Assignment => ({
      id: ids.newId(),
      reviewId: 'r',
      reviewerId: reviewerId as string,
      revieweeId: revieweeId as string,
      type: 'PEER',
      peerLabel: 'A',
      collaborationScore: 0,
      reason: 'Same team',
      status: 'NOT_STARTED',
    }));
    const peers = repairShortPeers(start, set, ids).filter((a) => a.type === 'PEER');
    for (const { accountId } of set) {
      expect(peers.filter((a) => a.revieweeId === accountId)).toHaveLength(3);
      expect(peers.filter((a) => a.reviewerId === accountId).length).toBeLessThanOrEqual(3);
    }
    expect(new Set(peers.map((a) => `${a.reviewerId}>${a.revieweeId}`)).size).toBe(peers.length);
    expect(peers.every((a) => a.reviewerId !== a.revieweeId)).toBe(true);
  });

  it('leaves nobody short for 4 to 20 people in 1 to 5 teams over many seeds', async () => {
    for (let size = 4; size <= 20; size += 1) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const teamCount = 1 + (seed % 5);
        const set = Array.from({ length: size }, (_, i): Participant => ({
          reviewId: 'r',
          accountId: `p${String(i).padStart(2, '0')}`,
          teamId: `t${i % teamCount}`,
        }));
        const result = await assignSamplePeers(
          [{ key: 'k', participants: set }],
          { periodFrom: '2027-01-01', periodTo: '2027-04-01' },
          {
            collaborators: { findCollaborators: async () => [] },
            ids: sequentialIds(),
            random: lcg(seed),
          },
        );
        expect(countPeopleWithoutThreePeers(result.get('k') ?? [])).toBe(0);
      }
    }
  });
});
