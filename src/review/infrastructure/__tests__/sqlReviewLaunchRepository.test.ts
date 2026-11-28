import { sqlReviewLaunchRepository } from '../sqlReviewRepository';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

describe('sqlReviewLaunchRepository.markLaunched', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset();
  });

  it('opens the review only while it is still Draft', async () => {
    mockExecute.mockResolvedValue({ rows: { affectedRows: 1 } });

    await expect(
      sqlReviewLaunchRepository.markLaunched('review-1', '2027-04-01T00:00:00.000Z'),
    ).resolves.toBe(true);

    expect(mockPrepare.mock.calls[0]?.[0]).toMatch(
      /SET status = 'OPEN', launched_at = \?\s+WHERE id = \? AND status = 'DRAFT'/,
    );
    expect(mockBindParams).toHaveBeenCalledWith('2027-04-01T00:00:00.000Z', 'review-1');
  });

  it('returns false when nothing changed', async () => {
    mockExecute.mockResolvedValue({ rows: { affectedRows: 0 } });

    await expect(sqlReviewLaunchRepository.markLaunched('review-1', 'now')).resolves.toBe(false);
  });
});
