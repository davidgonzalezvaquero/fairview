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

interface WriteResult {
  readonly rows: { readonly affectedRows: number };
}
interface StoredRow {
  readonly rows: readonly { readonly id: string; readonly updated_at: string }[];
}

const written = (affectedRows: number): WriteResult => ({ rows: { affectedRows } });
const stored = (id: string, updatedAt: string): StoredRow => ({
  rows: [{ id, updated_at: updatedAt }],
});

beforeEach(() => {
  mockCalls.length = 0;
  mockExecute.mockReset().mockResolvedValue({ rows: [] });
});

describe('sqlAnswerRepository', () => {
  it('upserts in one guarded statement', async () => {
    mockExecute
      .mockResolvedValueOnce(written(1))
      .mockResolvedValueOnce(stored('new-id', answer.updatedAt));

    await expect(sqlAnswerRepository.saveAnswer(answer)).resolves.toEqual(answer);

    const [upsert] = mockCalls;
    expect(upsert?.statement).toContain('INSERT INTO answers');
    expect(upsert?.statement).toContain('ON DUPLICATE KEY UPDATE');
    expect(upsert?.statement).toContain("assignments.status <> 'SUBMITTED'");
    expect(upsert?.statement).toContain("reviews.status = 'OPEN'");
    expect(upsert?.params).toEqual(['new-id', 'a1', 'q1', 4, null, answer.updatedAt, 'a1']);
  });

  it('keeps the id of the existing row', async () => {
    mockExecute
      .mockResolvedValueOnce(written(2))
      .mockResolvedValueOnce(stored('old-id', answer.updatedAt));

    const saved = await sqlAnswerRepository.saveAnswer({ ...answer, comment: 'Solid' });

    expect(saved).toEqual({ ...answer, id: 'old-id', comment: 'Solid' });
  });

  it('returns null when the guard blocks a new answer', async () => {
    mockExecute.mockResolvedValueOnce(written(0)).mockResolvedValueOnce({ rows: [] });

    await expect(sqlAnswerRepository.saveAnswer(answer)).resolves.toBeNull();
  });

  it('returns null when the guard keeps an earlier answer', async () => {
    mockExecute
      .mockResolvedValueOnce(written(0))
      .mockResolvedValueOnce(stored('old-id', '2026-01-01T00:00:00.000Z'));

    await expect(sqlAnswerRepository.saveAnswer(answer)).resolves.toBeNull();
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

  it('counts answers for many assignments in one grouped query', async () => {
    mockExecute.mockResolvedValueOnce({
      rows: [
        { assignment_id: 'a1', total: '2' },
        { assignment_id: 'a2', total: 1 },
      ],
    });

    const counts = await sqlAnswerRepository.countAnswersByAssignmentIds(
      ['a1', 'a2', 'a3'],
      ['q1', 'q2'],
    );

    expect(counts).toEqual(
      new Map([
        ['a1', 2],
        ['a2', 1],
      ]),
    );
    expect(mockCalls).toHaveLength(1);
    expect(mockCalls[0]?.statement).toContain('GROUP BY assignment_id');
    expect(mockCalls[0]?.statement).toContain(
      'assignment_id IN (?, ?, ?) AND question_id IN (?, ?)',
    );
    expect(mockCalls[0]?.params).toEqual(['a1', 'a2', 'a3', 'q1', 'q2']);
  });

  it('does not query when there are no assignments or no questions', async () => {
    await expect(sqlAnswerRepository.countAnswersByAssignmentIds([], ['q1'])).resolves.toEqual(
      new Map(),
    );
    await expect(sqlAnswerRepository.countAnswersByAssignmentIds(['a1'], [])).resolves.toEqual(
      new Map(),
    );
    expect(mockCalls).toHaveLength(0);
  });
});
