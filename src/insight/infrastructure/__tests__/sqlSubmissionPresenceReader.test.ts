import { sqlSubmissionPresenceReader } from '../sqlSubmissionPresenceReader';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

describe('sqlSubmissionPresenceReader', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset();
  });

  it('asks once for all reviews with IN and GROUP BY', async () => {
    mockExecute.mockResolvedValue({ rows: [{ review_id: 'r1' }, { review_id: 'r3' }] });

    const found = await sqlSubmissionPresenceReader.listReviewIdsWithSubmissions([
      'r1',
      'r2',
      'r3',
    ]);

    expect([...found]).toEqual(['r1', 'r3']);
    expect(mockPrepare).toHaveBeenCalledTimes(1);
    const query = String(mockPrepare.mock.calls[0]?.[0]);
    expect(query).toMatch(/review_id IN \(\?, \?, \?\)/);
    expect(query).toMatch(/status = 'SUBMITTED'/);
    expect(query).toMatch(/removed_at IS NULL/);
    expect(query).toMatch(/GROUP BY review_id/);
    expect(mockBindParams).toHaveBeenCalledWith('r1', 'r2', 'r3');
  });

  it('runs no query for an empty list', async () => {
    await expect(sqlSubmissionPresenceReader.listReviewIdsWithSubmissions([])).resolves.toEqual(
      new Set(),
    );
    expect(mockPrepare).not.toHaveBeenCalled();
  });
});
