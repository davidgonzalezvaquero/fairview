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
    expect(peersForA[0]?.reviewerId).toBe('b');
    expect(peersForA[0]?.peerLabel).toBe('A');
    expect(peersForA[0]?.reason).toBe('14 shared work items · 2 comments');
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
});
