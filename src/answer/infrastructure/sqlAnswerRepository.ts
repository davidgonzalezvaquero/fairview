import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Answer, Rating } from '../../shared/types';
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
const SELECT_ANSWER_ID = `SELECT id FROM answers
  WHERE assignment_id = ? AND question_id = ? LIMIT 1`;
const UPDATE_ANSWER = `UPDATE answers SET rating = ?, comment = ?, updated_at = ? WHERE id = ?`;
const INSERT_ANSWER = `INSERT INTO answers
  (id, assignment_id, question_id, rating, comment, updated_at) VALUES (?, ?, ?, ?, ?, ?)`;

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

  /** `answers` has no unique index on the pair, so the upsert is a lookup then a write. */
  async saveAnswer(answer: Answer): Promise<Answer> {
    const found = await sql
      .prepare<Pick<AnswerRow, 'id'>>(SELECT_ANSWER_ID)
      .bindParams(answer.assignmentId, answer.questionId)
      .execute();
    const existingId = found.rows[0]?.id;

    if (existingId) {
      await sql
        .prepare<UpdateQueryResponse>(UPDATE_ANSWER)
        .bindParams(answer.rating, answer.comment ?? null, answer.updatedAt, existingId)
        .execute();
      return { ...answer, id: existingId };
    }

    await sql
      .prepare<UpdateQueryResponse>(INSERT_ANSWER)
      .bindParams(
        answer.id,
        answer.assignmentId,
        answer.questionId,
        answer.rating,
        answer.comment ?? null,
        answer.updatedAt,
      )
      .execute();
    return answer;
  },
};
