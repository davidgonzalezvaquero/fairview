import type { Review } from '../../../../shared/types';
import { isReviewVisibleTo } from '../isReviewVisibleTo';

const review = (isSample?: boolean): Review => ({
  id: 'r1',
  name: 'r1',
  status: 'OPEN',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-loader',
  isSample,
});

describe('isReviewVisibleTo', () => {
  it('shows real reviews to everyone', () => {
    expect(isReviewVisibleTo(review(), 'acc-other')).toBe(true);
    expect(isReviewVisibleTo(review(false), 'acc-other')).toBe(true);
  });

  it('shows a sample only to the person who loaded it', () => {
    expect(isReviewVisibleTo(review(true), 'acc-loader')).toBe(true);
    expect(isReviewVisibleTo(review(true), 'acc-other')).toBe(false);
  });
});
