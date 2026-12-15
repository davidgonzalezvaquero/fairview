import { sqlPendingWorkRepository } from '../sqlPendingWorkRepository';

const mockExecute = jest.fn();
const mockCalls: { statement: string; params: unknown[] }[] = [];

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => ({
      bindParams: (...params: unknown[]) => {
        mockCalls.push({ statement, params });
        return { execute: mockExecute };
      },
    }),
  },
}));

beforeEach(() => {
  mockCalls.length = 0;
  mockExecute.mockReset().mockResolvedValue({ rows: [] });
});

describe('sqlPendingWorkRepository', () => {
  it('counts unsubmitted, active tasks of Open reviews in a single query', async () => {
    mockExecute.mockResolvedValueOnce({ rows: [{ total: '3' }] });

    await expect(sqlPendingWorkRepository.countPending('acc-me')).resolves.toBe(3);

    expect(mockCalls).toHaveLength(1);
    expect(mockCalls[0]?.params).toEqual(['acc-me', 'acc-me']);
    expect(mockCalls[0]?.statement).toContain('r.is_sample = 0 OR r.created_by = ?');
    expect(mockCalls[0]?.statement).toContain("r.status = 'OPEN'");
    expect(mockCalls[0]?.statement).toContain('removed_at IS NULL');
    expect(mockCalls[0]?.statement).toContain("status <> 'SUBMITTED'");
  });

  it('lists closed reviews not dismissed yet in a single query', async () => {
    mockExecute.mockResolvedValueOnce({ rows: [{ id: 'r1', name: '2026 year-end review' }] });

    await expect(sqlPendingWorkRepository.listUndismissedClosedReviews('acc-me')).resolves.toEqual([
      { reviewId: 'r1', reviewName: '2026 year-end review' },
    ]);

    expect(mockCalls).toHaveLength(1);
    expect(mockCalls[0]?.statement).toContain("r.status = 'CLOSED'");
    expect(mockCalls[0]?.statement).toContain('NOT EXISTS');
    expect(mockCalls[0]?.statement).toContain('r.is_sample = 0');
  });

  it('dismisses a notice without failing when it was already dismissed', async () => {
    await sqlPendingWorkRepository.dismissClosedReview('acc-me', 'r1', '2026-12-05T10:00:00.000Z');

    expect(mockCalls[0]?.statement).toContain('INSERT IGNORE');
    expect(mockCalls[0]?.statement).toContain("r.status = 'CLOSED'");
    expect(mockCalls[0]?.statement).toContain('r.is_sample = 0');
    expect(mockCalls[0]?.params).toEqual(['acc-me', '2026-12-05T10:00:00.000Z', 'r1', 'acc-me']);
  });
});
