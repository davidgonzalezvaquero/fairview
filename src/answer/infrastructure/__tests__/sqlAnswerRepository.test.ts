import type { Answer } from '../../../shared/types';
import { sqlAnswerRepository } from '../sqlAnswerRepository';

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

const answer: Answer = {
  id: 'new-id',
  assignmentId: 'a1',
  questionId: 'q1',
  rating: 4,
  updatedAt: '2026-01-02T00:00:00.000Z',
};

beforeEach(() => {
  mockCalls.length = 0;
  mockExecute.mockReset().mockResolvedValue({ rows: [] });
});

describe('sqlAnswerRepository', () => {
  it('inserts when the assignment has no answer for the question', async () => {
    await expect(sqlAnswerRepository.saveAnswer(answer)).resolves.toEqual(answer);

    expect(mockCalls[0]?.params).toEqual(['a1', 'q1']);
    expect(mockCalls[1]?.statement).toContain('INSERT INTO answers');
    expect(mockCalls[1]?.params).toEqual(['new-id', 'a1', 'q1', 4, null, answer.updatedAt]);
  });

  it('updates the existing row and keeps its id', async () => {
    mockExecute.mockResolvedValueOnce({ rows: [{ id: 'old-id' }] });

    const saved = await sqlAnswerRepository.saveAnswer({ ...answer, comment: 'Solid' });

    expect(saved.id).toBe('old-id');
    expect(mockCalls).toHaveLength(2);
    expect(mockCalls[1]?.statement).toContain('UPDATE answers');
    expect(mockCalls[1]?.params).toEqual([4, 'Solid', answer.updatedAt, 'old-id']);
  });

  it('maps a null comment to absent', async () => {
    mockExecute.mockResolvedValueOnce({
      rows: [
        {
          id: 'x',
          assignment_id: 'a1',
          question_id: 'q1',
          rating: 3,
          comment: null,
          updated_at: answer.updatedAt,
        },
      ],
    });

    const [row] = await sqlAnswerRepository.listAnswers('a1');

    expect(row).toEqual({ ...answer, id: 'x', rating: 3, comment: undefined });
  });
});
