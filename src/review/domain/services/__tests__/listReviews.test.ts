import type { Review, ReviewSummaryView } from '../../../../shared/types';
import type { ReviewRepository, ReviewSummaryBuilder } from '../../ports';
import { listReviews, sortReviews } from '../listReviews';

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

describe('listReviews', () => {
  it('builds every summary in one batch, in the sorted order', async () => {
    const repository: ReviewRepository = {
      listReviews: async () => [review('open', 'OPEN', '2027-01-01'), review('draft', 'DRAFT', '2027-02-01')],
      getReview: async () => null,
      saveDraft: async (value) => value,
      listQuestions: async () => [],
    };
    const views: ReviewSummaryBuilder = {
      buildSummaries: async (values) =>
        values.map(
          (value) =>
            ({ ...value, peopleCount: 1, completion: { submitted: 0, expected: 1, submittedSelf: 0, expectedSelf: 1, submittedPeers: 0, expectedPeers: 0, percentage: 0 } }) as ReviewSummaryView,
        ),
      buildDetail: async () => {
        throw new Error('not used');
      },
    };
    const result = await listReviews(undefined, { repository, views });
    expect(result.map((item) => item.id)).toEqual(['draft', 'open']);
  });
});
