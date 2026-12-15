import type { Review } from '../../../shared/types';
import { sortReviews } from '../sortReviews';

const review = (id: string, status: Review['status'], periodFrom: string): Review => ({
  id,
  name: id,
  status,
  periodFrom,
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
});

describe('sortReviews', () => {
  it('groups by Draft, Open, Closed and sorts each group by period descending', () => {
    const sorted = sortReviews([
      review('closed-old', 'CLOSED', '2025-01-01'),
      review('open', 'OPEN', '2027-01-01'),
      review('draft-old', 'DRAFT', '2026-01-01'),
      review('draft-new', 'DRAFT', '2027-01-01'),
      review('closed-new', 'CLOSED', '2026-01-01'),
    ]);
    expect(sorted.map((item) => item.id)).toEqual([
      'draft-new',
      'draft-old',
      'open',
      'closed-new',
      'closed-old',
    ]);
  });
});
