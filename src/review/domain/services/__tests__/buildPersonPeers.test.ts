import type { AssignedPeerView } from '../../entities';
import { buildPersonPeers } from '../buildPersonPeers';

const peer = (
  displayName: string,
  status: AssignedPeerView['status'] = 'NOT_STARTED',
): AssignedPeerView => ({
  assignmentId: `as-${displayName}`,
  reviewerAccountId: `secret-${displayName}`,
  displayName,
  reason: 'Same team',
  status,
});

describe('buildPersonPeers', () => {
  it('lists Draft peers by name without the reviewer accountId', () => {
    const view = buildPersonPeers('DRAFT', [peer('Marta'), peer('Bruno')], 'SUBMITTED');

    expect(view.peers.map((item) => item.displayName)).toEqual(['Bruno', 'Marta']);
    expect(view).not.toHaveProperty('peerReviews');
    expect(view).not.toHaveProperty('selfReviewSubmitted');
    expect(JSON.stringify(view)).not.toContain('secret-');
  });

  it('does not keep the storage order between namesakes', () => {
    const first = { ...peer('Ana'), assignmentId: 'as-1' };
    const second = { ...peer('Ana'), assignmentId: 'as-2' };

    const view = buildPersonPeers('DRAFT', [second, first], 'NOT_STARTED');

    expect(view.peers.map((item) => item.assignmentId)).toEqual(['as-1', 'as-2']);
  });

  it.each(['OPEN', 'CLOSED'] as const)('counts only submitted peer reviews when %s', (status) => {
    const peers = [peer('Marta', 'SUBMITTED'), peer('Bruno', 'IN_PROGRESS'), peer('Ana')];
    const view = buildPersonPeers(status, peers, 'IN_PROGRESS');

    expect(view).toEqual({
      peers: [],
      peerCount: 3,
      hasFewPeers: false,
      selfReviewSubmitted: false,
      selfReviewStatus: 'IN_PROGRESS',
      isComplete: false,
      peerReviews: { submitted: 1, expected: 3 },
    });
  });

  it('expects no peer reviews when every peer was removed', () => {
    expect(buildPersonPeers('OPEN', [], 'SUBMITTED')).toEqual({
      peers: [],
      peerCount: 0,
      hasFewPeers: true,
      selfReviewSubmitted: true,
      selfReviewStatus: 'SUBMITTED',
      isComplete: false,
    });
  });

  it('leaves out the peer progress below 3 peers (D-03)', () => {
    const view = buildPersonPeers('OPEN', [peer('Marta', 'SUBMITTED')], 'SUBMITTED');

    expect(view).not.toHaveProperty('peerReviews');
    expect(view.hasFewPeers).toBe(true);
  });

  it('is complete once the self-review and 3 of 3 peer reviews are submitted', () => {
    const peers = ['A', 'B', 'C'].map((name) => peer(name, 'SUBMITTED'));

    expect(buildPersonPeers('CLOSED', peers, 'SUBMITTED').isComplete).toBe(true);
    expect(buildPersonPeers('CLOSED', peers, 'IN_PROGRESS').isComplete).toBe(false);
  });

  it('is never complete with fewer than 3 peers', () => {
    const peers = ['A', 'B'].map((name) => peer(name, 'SUBMITTED'));

    expect(buildPersonPeers('CLOSED', peers, 'SUBMITTED').isComplete).toBe(false);
  });

  it('counts the peers in Draft without saying who', () => {
    expect(buildPersonPeers('DRAFT', [peer('Marta'), peer('Bruno')], 'NOT_STARTED').peerCount).toBe(
      2,
    );
  });
});
