import { sqlReviewCountsRepository } from '../sqlReviewCountsRepository';

const mockStatements: string[] = [];
const mockBindParams = jest.fn();
const mockRows: unknown[][] = [];

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => {
      mockStatements.push(statement);
      return {
        bindParams: (...params: unknown[]) => {
          mockBindParams(...params);
          return { execute: async () => ({ rows: mockRows.shift() ?? [] }) };
        },
      };
    },
  },
}));

beforeEach(() => {
  mockStatements.length = 0;
  mockRows.length = 0;
  mockBindParams.mockClear();
});

describe('sqlReviewCountsRepository', () => {
  it('reads every review with two queries, whatever their number', async () => {
    await sqlReviewCountsRepository.countByReview(['r1', 'r2', 'r3']);

    expect(mockStatements).toHaveLength(2);
    for (const statement of mockStatements) {
      expect(statement).toContain('review_id IN (?, ?, ?)');
      expect(statement).toContain('GROUP BY review_id');
    }
    expect(mockBindParams).toHaveBeenCalledWith('r1', 'r2', 'r3');
  });

  it('counts persisted participants and only active assignments', async () => {
    await sqlReviewCountsRepository.countByReview(['r1']);

    const [people, assignments] = mockStatements;
    expect(people).toContain('FROM participants');
    expect(assignments).toContain('FROM assignments');
    expect(assignments).toContain('removed_at IS NULL');
    expect(assignments).not.toContain('answers');
  });

  it('adds up people, expected and submitted by type, and zero for reviews without rows', async () => {
    // Forge SQL can return COUNT(*) as a string.
    mockRows.push(
      [{ review_id: 'r1', total: '3' }],
      [
        { review_id: 'r1', type: 'SELF', status: 'SUBMITTED', total: 1 },
        { review_id: 'r1', type: 'SELF', status: 'NOT_STARTED', total: 2 },
        { review_id: 'r1', type: 'PEER', status: 'SUBMITTED', total: '2' },
        { review_id: 'r1', type: 'PEER', status: 'IN_PROGRESS', total: 4 },
      ],
    );

    const counts = await sqlReviewCountsRepository.countByReview(['r1', 'r2']);

    expect(counts.get('r1')).toEqual({
      peopleCount: 3,
      submittedSelf: 1,
      expectedSelf: 3,
      submittedPeers: 2,
      expectedPeers: 6,
    });
    expect(counts.get('r2')).toEqual({
      peopleCount: 0,
      submittedSelf: 0,
      expectedSelf: 0,
      submittedPeers: 0,
      expectedPeers: 0,
    });
  });

  it('runs no query for an empty list', async () => {
    await expect(sqlReviewCountsRepository.countByReview([])).resolves.toEqual(new Map());
    expect(mockStatements).toHaveLength(0);
  });
});
