import type { Assignment } from '../../../../shared/types';
import type { CollaborationSignal } from '../../entities';
import type { AssignPeersInput, IdProvider, TeamworkGraphGateway } from '../../ports';
import { assignPeers, collaborationScore } from '../assignPeers';

let counter = 0;
const ids: IdProvider = { newId: () => `id-${++counter}` };

const input = (): AssignPeersInput => ({
  reviewId: 'review-1',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  participants: [
    { reviewId: 'review-1', accountId: 'a', teamId: 'team-1' },
    { reviewId: 'review-1', accountId: 'b', teamId: 'team-1' },
    { reviewId: 'review-1', accountId: 'c', teamId: 'team-1' },
    { reviewId: 'review-1', accountId: 'd', teamId: 'team-1' },
    { reviewId: 'review-1', accountId: 'e', teamId: 'team-1' },
  ],
});

const gateway = (): TeamworkGraphGateway => ({
  findCollaborators: async () => [],
});

const signal = (
  accountId: string,
  counts: Partial<Omit<CollaborationSignal, 'accountId'>>,
): CollaborationSignal => ({
  accountId,
  workItemsShared: 0,
  commentsCrossed: 0,
  pagesCoedited: 0,
  goalsShared: 0,
  ...counts,
});

/** Only reviewee "a" has signals, so "a" is processed first. */
const signalsForA = (weights: Record<string, number>): TeamworkGraphGateway => ({
  findCollaborators: async ({ revieweeId }) =>
    revieweeId === 'a'
      ? Object.entries(weights).map(([accountId, count]) =>
          signal(accountId, { workItemsShared: count }),
        )
      : [],
});

const peersOf = (assignments: readonly Assignment[], revieweeId: string): readonly Assignment[] =>
  assignments.filter((item) => item.type === 'PEER' && item.revieweeId === revieweeId);

describe('collaborationScore', () => {
  it('applies the exact weights from the definition', () => {
    expect(
      collaborationScore({
        accountId: 'b',
        workItemsShared: 14,
        commentsCrossed: 22,
        pagesCoedited: 1,
        goalsShared: 2,
      }),
    ).toBe(42 + 22 + 2 + 4);
  });
});

describe('assignPeers', () => {
  it('assigns at most three peers per reviewee and a readable reason', async () => {
    const collaborators: TeamworkGraphGateway = {
      ...gateway(),
      findCollaborators: async ({ revieweeId, candidateIds }) =>
        candidateIds
          .filter((accountId) => accountId !== revieweeId)
          .map((accountId) => ({
            accountId,
            workItemsShared: accountId === 'b' ? 14 : 1,
            commentsCrossed: 2,
            pagesCoedited: 0,
            goalsShared: 0,
          })),
    };
    const assignments = await assignPeers(input(), { collaborators, ids });
    const peersForA = assignments.filter(
      (assignment) => assignment.type === 'PEER' && assignment.revieweeId === 'a',
    );
    expect(peersForA).toHaveLength(3);
    expect(peersForA.map((assignment) => assignment.peerLabel)).toEqual(['A', 'B', 'C']);
    expect(peersForA.find((assignment) => assignment.reviewerId === 'b')?.reason).toBe(
      '14 shared work items · 2 comments',
    );
    expect(assignments.filter((assignment) => assignment.type === 'SELF')).toHaveLength(5);
  });

  it('respects the three-peer reviewer limit', async () => {
    const base = input();
    const many: AssignPeersInput = {
      ...base,
      participants: Array.from({ length: 10 }, (_, index) => ({
        reviewId: 'review-1',
        accountId: `person-${index}`,
        teamId: 'team-1',
      })),
    };
    const assignments = await assignPeers(many, { collaborators: gateway(), ids });
    for (const participant of many.participants) {
      const assignedCount = assignments.filter(
        (assignment) => assignment.type === 'PEER' && assignment.reviewerId === participant.accountId,
      ).length;
      expect(assignedCount).toBeLessThanOrEqual(3);
    }
  });

  it('falls back to same-team people when no collaboration signal exists', async () => {
    const assignments = await assignPeers(input(), { collaborators: gateway(), ids });
    const peersForA = assignments.filter(
      (assignment) => assignment.type === 'PEER' && assignment.revieweeId === 'a',
    );
    expect(peersForA).toHaveLength(3);
    expect(peersForA.every((assignment) => assignment.reason === 'Same team')).toBe(true);
  });

  it('never assigns the reviewee manager as a peer', async () => {
    const base = input();
    const withManager: AssignPeersInput = {
      ...base,
      participants: base.participants.map((participant, index) =>
        index === 0 ? { ...participant, managerAccountId: 'b' } : participant,
      ),
    };
    const assignments = await assignPeers(withManager, { collaborators: gateway(), ids });
    const reviewersForA = assignments
      .filter((assignment) => assignment.type === 'PEER' && assignment.revieweeId === 'a')
      .map((assignment) => assignment.reviewerId);
    expect(reviewersForA).not.toContain('b');
  });

  it('never assigns a person as their own peer', async () => {
    const assignments = await assignPeers(input(), { collaborators: gateway(), ids });
    const peers = assignments.filter((item) => item.type === 'PEER');
    expect(peers.every((item) => item.reviewerId !== item.revieweeId)).toBe(true);
  });

  it('falls back only to same-team people, lowest load first', async () => {
    const base = input();
    const mixed: AssignPeersInput = {
      ...base,
      participants: [
        ...base.participants,
        { reviewId: 'review-1', accountId: 'outsider', teamId: 'team-2' },
      ],
    };
    const assignments = await assignPeers(mixed, { collaborators: signalsForA({ b: 5 }), ids });
    const reviewersOf = (revieweeId: string): readonly string[] =>
      peersOf(assignments, revieweeId).map((item) => item.reviewerId);

    expect([...reviewersOf('a')].sort()).toEqual(['b', 'c', 'd']);
    // For "b", the teammates still without load ("a" and "e") come first.
    expect(reviewersOf('b')).toEqual(expect.arrayContaining(['a', 'e']));
    expect(reviewersOf('b')).not.toContain('outsider');
    expect(reviewersOf('outsider')).toEqual([]);
  });

  it('keeps labels stable when the scores or the participant order change', async () => {
    const labels = async (
      weights: Record<string, number>,
      source: AssignPeersInput,
    ): Promise<Record<string, string | undefined>> => {
      const assignments = await assignPeers(source, { collaborators: signalsForA(weights), ids });
      return Object.fromEntries(
        peersOf(assignments, 'a').map((item) => [item.reviewerId, item.peerLabel]),
      );
    };
    const first = await labels({ b: 9, c: 5, d: 1 }, input());
    const second = await labels(
      { b: 1, c: 5, d: 9 },
      { ...input(), participants: [...input().participants].reverse() },
    );
    expect(Object.keys(first).sort()).toEqual(['b', 'c', 'd']);
    expect(second).toEqual(first);
  });

  it('does not order labels by score', async () => {
    const collaborators = signalsForA({ b: 9, c: 5, d: 1 });
    const topScorerLabels = new Set<string | undefined>();
    for (let index = 0; index < 20; index += 1) {
      const assignments = await assignPeers(
        { ...input(), reviewId: `review-${index}` },
        { collaborators, ids },
      );
      topScorerLabels.add(
        peersOf(assignments, 'a').find((item) => item.reviewerId === 'b')?.peerLabel,
      );
    }
    expect(topScorerLabels.size).toBe(3);
  });
});
