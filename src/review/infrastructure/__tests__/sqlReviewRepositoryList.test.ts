import { sqlReviewRepository } from '../sqlReviewRepository';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

const row = (isSample: number): Record<string, unknown> => ({
  id: 'r1',
  name: 'r1',
  status: 'OPEN',
  period_from: '2027-01-01',
  period_to: '2027-03-31',
  window_opens: '2027-04-01',
  window_closes: '2027-04-15',
  team_ids: '[]',
  created_by: 'acc-1',
  launched_at: null,
  closed_at: null,
  is_sample: isSample,
});

describe('sqlReviewRepository.listReviews sample scope', () => {
  beforeEach(() => {
    mockExecute.mockReset().mockResolvedValue({ rows: [row(1), row(0)] });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockPrepare
      .mockReset()
      .mockReturnValue({ bindParams: mockBindParams, execute: mockExecute });
  });

  it('NONE keeps only real reviews, in one statement, and maps is_sample', async () => {
    const reviews = await sqlReviewRepository.listReviews({ samples: { kind: 'NONE' } });
    expect(mockPrepare).toHaveBeenCalledTimes(1);
    expect(String(mockPrepare.mock.calls[0]?.[0])).toContain('WHERE is_sample = 0');
    expect(reviews.map((item) => item.isSample)).toEqual([true, false]);
  });

  it('ALL adds no sample filter', async () => {
    await sqlReviewRepository.listReviews({ samples: { kind: 'ALL' } });
    expect(String(mockPrepare.mock.calls[0]?.[0])).not.toContain('WHERE');
    expect(mockBindParams).not.toHaveBeenCalled();
  });

  it('OWNED_BY adds real reviews plus the owner samples, combined with status', async () => {
    await sqlReviewRepository.listReviews({
      status: 'CLOSED',
      samples: { kind: 'OWNED_BY', accountId: 'acc-9' },
    });
    expect(String(mockPrepare.mock.calls[0]?.[0])).toContain(
      'WHERE status = ? AND (is_sample = 0 OR created_by = ?)',
    );
    expect(mockBindParams).toHaveBeenCalledWith('CLOSED', 'acc-9');
  });
});
