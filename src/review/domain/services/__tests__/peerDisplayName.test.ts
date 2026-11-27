import type { Assignment } from '../../../../shared/types';
import { peerDisplayName } from '../peerDisplayName';

const assignment = (peerLabel?: Assignment['peerLabel']): Assignment => ({
  id: 'assignment-1',
  reviewId: 'review-1',
  revieweeId: 'reviewee',
  reviewerId: 'secret-account-id',
  type: 'PEER',
  status: 'NOT_STARTED',
  ...(peerLabel ? { peerLabel } : {}),
});

describe('peerDisplayName', () => {
  it('uses the stable Peer A/B/C label instead of the reviewer identity', () => {
    expect(peerDisplayName(assignment('A'))).toBe('Peer A');
    expect(peerDisplayName(assignment('B'))).toBe('Peer B');
    expect(peerDisplayName(assignment('C'))).toBe('Peer C');
  });

  it('never includes the reviewer account id', () => {
    expect(peerDisplayName(assignment('B'))).not.toContain('secret-account-id');
  });
});
