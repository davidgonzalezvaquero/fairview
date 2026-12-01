import type { Review } from '../../../../shared/types';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import { listTeamReviews } from '../listTeamReviews';

const make = (id: string, status: Review['status'], periodFrom: string): Review => ({
  id,
  name: `Review ${id}`,
  status,
  periodFrom,
  periodTo: '2027-12-31',
  windowOpens: '2028-01-01',
  windowCloses: '2028-01-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
});

describe('listTeamReviews', () => {
  it('asks only for the viewer and orders Open before Closed, newest period first', async () => {
    const reviews = {
      listReviewsManagedBy: jest.fn(async () => [
        make('closed-old', 'CLOSED', '2025-01-01'),
        make('open-old', 'OPEN', '2026-01-01'),
        make('closed-new', 'CLOSED', '2026-01-01'),
        make('open-new', 'OPEN', '2027-01-01'),
      ]),
    };

    const result = await listTeamReviews({ actorAccountId: 'acc-boss' }, { reviews });

    expect(reviews.listReviewsManagedBy).toHaveBeenCalledWith('acc-boss');
    expect(result.map((review) => review.id)).toEqual([
      'open-new',
      'open-old',
      'closed-new',
      'closed-old',
    ]);
  });

  it('never returns a Draft, even if the repository did', async () => {
    const reviews = {
      listReviewsManagedBy: jest.fn(async () => [make('draft', 'DRAFT', '2027-01-01')]),
    };

    await expect(listTeamReviews({ actorAccountId: 'acc-boss' }, { reviews })).resolves.toEqual([]);
  });

  it('returns only the view fields: no accountId, creator or team ids', async () => {
    const reviews = {
      listReviewsManagedBy: jest.fn(async () => [make('open', 'OPEN', '2027-01-01')]),
    };

    const [view] = await listTeamReviews({ actorAccountId: 'acc-boss' }, { reviews });

    expect(Object.keys(view ?? {}).sort()).toEqual([
      'id',
      'name',
      'periodFrom',
      'periodTo',
      'status',
    ]);
    expect(findPeerAuthorLeak(view)).toBeUndefined();
    expect(JSON.stringify(view)).not.toMatch(/acc-|createdBy|teamIds/);
  });
});
