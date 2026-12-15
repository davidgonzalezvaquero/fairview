import { sqlInsightReviewRepository } from '../sqlInsightReviewRepository';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();
const mockListReviews = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));
jest.mock('../../../review/infrastructure/sqlReviewRepository', () => ({
  sqlReviewRepository: { listReviews: () => mockListReviews() },
}));

const review = (
  id: string,
  status: 'DRAFT' | 'OPEN' | 'CLOSED',
): { id: string; status: string } => ({ id, status });

describe('sqlInsightReviewRepository.listReviewsManagedBy', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset();
    mockListReviews.mockReset();
  });

  it('joins participants, asks for Open and Closed only and binds the manager', async () => {
    mockExecute.mockResolvedValue({ rows: [{ id: 'r1' }, { id: 'r3' }] });
    mockListReviews.mockResolvedValue([
      review('r1', 'OPEN'),
      review('r2', 'CLOSED'),
      review('r3', 'CLOSED'),
    ]);

    const found = await sqlInsightReviewRepository.listReviewsManagedBy('acc-boss');

    expect(found.map((r) => r.id)).toEqual(['r1', 'r3']);
    const query = String(mockPrepare.mock.calls[0]?.[0]);
    expect(query).toMatch(/SELECT DISTINCT/);
    expect(query).toMatch(/JOIN participants p ON p\.review_id = r\.id/);
    expect(query).toMatch(/p\.manager_account_id = \?/);
    expect(query).toMatch(/r\.status IN \('OPEN', 'CLOSED'\)/);
    expect(mockBindParams).toHaveBeenCalledWith('acc-boss');
  });

  it('does not list reviews when the viewer manages nobody', async () => {
    mockExecute.mockResolvedValue({ rows: [] });

    await expect(sqlInsightReviewRepository.listReviewsManagedBy('acc-x')).resolves.toEqual([]);
    expect(mockListReviews).not.toHaveBeenCalled();
  });
});
