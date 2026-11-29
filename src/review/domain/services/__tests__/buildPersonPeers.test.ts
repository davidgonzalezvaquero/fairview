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
    const view = buildPersonPeers('DRAFT', [peer('Marta'), peer('Bruno')]);

    expect(view.peers.map((item) => item.displayName)).toEqual(['Bruno', 'Marta']);
    expect(view).not.toHaveProperty('peerReviews');
    expect(JSON.stringify(view)).not.toContain('secret-');
  });

  it('does not keep the storage order between namesakes', () => {
    const first = { ...peer('Ana'), assignmentId: 'as-1' };
    const second = { ...peer('Ana'), assignmentId: 'as-2' };

    const view = buildPersonPeers('DRAFT', [second, first]);

    expect(view.peers.map((item) => item.assignmentId)).toEqual(['as-1', 'as-2']);
  });

  it.each(['OPEN', 'CLOSED'] as const)('counts only submitted peer reviews when %s', (status) => {
    const view = buildPersonPeers(status, [
      peer('Marta', 'SUBMITTED'),
      peer('Bruno', 'IN_PROGRESS'),
      peer('Ana'),
    ]);

    expect(view).toEqual({ peers: [], peerReviews: { submitted: 1, expected: 3 } });
  });

  it('expects no peer reviews when every peer was removed', () => {
    expect(buildPersonPeers('OPEN', [])).toEqual({
      peers: [],
      peerReviews: { submitted: 0, expected: 0 },
    });
  });
});
