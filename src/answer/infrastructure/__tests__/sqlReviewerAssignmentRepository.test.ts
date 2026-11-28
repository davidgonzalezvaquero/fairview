import { sqlReviewerAssignmentRepository } from '../sqlReviewerAssignmentRepository';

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

describe('sqlReviewerAssignmentRepository', () => {
  it('never returns removed assignments', async () => {
    await expect(sqlReviewerAssignmentRepository.findAssignment('a1')).resolves.toBeNull();
    await sqlReviewerAssignmentRepository.listByReviewer('reviewer');

    expect(mockCalls.map((call) => call.params)).toEqual([['a1'], ['reviewer']]);
    for (const call of mockCalls) {
      expect(call.statement).toContain('removed_at IS NULL');
    }
  });

  it('maps nullable columns to absent fields', async () => {
    mockExecute.mockResolvedValueOnce({
      rows: [
        {
          id: 'a1',
          review_id: 'r1',
          reviewee_id: 'u1',
          reviewer_id: 'u1',
          type: 'SELF',
          peer_label: null,
          collaboration_score: null,
          reason: null,
          status: 'NOT_STARTED',
        },
      ],
    });

    await expect(sqlReviewerAssignmentRepository.findAssignment('a1')).resolves.toEqual({
      id: 'a1',
      reviewId: 'r1',
      revieweeId: 'u1',
      reviewerId: 'u1',
      type: 'SELF',
      status: 'NOT_STARTED',
    });
  });

  it('never reopens a submitted assignment', async () => {
    await sqlReviewerAssignmentRepository.updateStatus('a1', 'IN_PROGRESS');

    expect(mockCalls[0]?.statement).toContain("status <> 'SUBMITTED'");
    expect(mockCalls[0]?.params).toEqual(['IN_PROGRESS', 'a1']);
  });
});
