import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Answer, Rating } from '../../shared/types';
import { inClause } from '../../shared/infrastructure/sql/inClause';
import type { AnswerRepository } from '../domain/ports';

interface AnswerRow {
  readonly id: string;
  readonly assignment_id: string;
  readonly question_id: string;
  readonly rating: Rating;
  readonly comment: string | null;
  readonly updated_at: string;
}

const SELECT_ANSWERS = `SELECT id, assignment_id, question_id, rating, comment, updated_at
  FROM answers WHERE assignment_id = ?`;
interface AnswerCountRow {
  readonly assignment_id: string;
  readonly total: number | string;
}

const countAnswers = (assignmentCount: number, questionCount: number): string =>
  `SELECT assignment_id, COUNT(*) AS total FROM answers
  WHERE assignment_id IN ${inClause(assignmentCount)} AND question_id IN ${inClause(questionCount)}
  GROUP BY assignment_id`;
const SELECT_ANSWER = `SELECT id, updated_at FROM answers
  WHERE assignment_id = ? AND question_id = ? LIMIT 1`;
/**
 * One statement, so two autosaves cannot create two rows (unique index v011). The SELECT
 * yields a row only while the assignment is pending and its review Open: a save that races
 * with Submit or with closing the review writes nothing.
 */
const UPSERT_ANSWER = `INSERT INTO answers
  (id, assignment_id, question_id, rating, comment, updated_at)
  SELECT ?, ?, ?, ?, ?, ? FROM assignments
  JOIN reviews ON reviews.id = assignments.review_id
  WHERE assignments.id = ? AND assignments.status <> 'SUBMITTED'
    AND assignments.removed_at IS NULL AND reviews.status = 'OPEN'
  ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment),
    updated_at = VALUES(updated_at)`;

const toAnswer = (row: AnswerRow): Answer => ({
  id: row.id,
  assignmentId: row.assignment_id,
  questionId: row.question_id,
  rating: row.rating,
  comment: row.comment ?? undefined,
  updatedAt: row.updated_at,
});

export const sqlAnswerRepository: AnswerRepository = {
  async listAnswers(assignmentId: string): Promise<readonly Answer[]> {
    const result = await sql.prepare<AnswerRow>(SELECT_ANSWERS).bindParams(assignmentId).execute();
    return result.rows.map(toAnswer);
  },

  async countAnswersByAssignmentIds(
    assignmentIds: readonly string[],
    questionIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    if (assignmentIds.length === 0 || questionIds.length === 0) return new Map();
    const result = await sql
      .prepare<AnswerCountRow>(countAnswers(assignmentIds.length, questionIds.length))
      .bindParams(...assignmentIds, ...questionIds)
      .execute();
    return new Map(result.rows.map((row) => [row.assignment_id, Number(row.total)]));
  },

  async saveAnswer(answer: Answer): Promise<Answer | null> {
    const write = await sql
      .prepare<UpdateQueryResponse>(UPSERT_ANSWER)
      .bindParams(
        answer.id,
        answer.assignmentId,
        answer.questionId,
        answer.rating,
        answer.comment ?? null,
        answer.updatedAt,
        answer.assignmentId,
      )
      .execute();
    const found = await sql
      .prepare<Pick<AnswerRow, 'id' | 'updated_at'>>(SELECT_ANSWER)
      .bindParams(answer.assignmentId, answer.questionId)
      .execute();
    const row = found.rows[0];
    if (!row) return null;
    // No affected rows and another timestamp: the guard blocked the write.
    if (write.rows.affectedRows === 0 && row.updated_at !== answer.updatedAt) return null;
    return { ...answer, id: row.id };
  },
};
