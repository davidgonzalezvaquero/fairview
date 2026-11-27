import { sql } from '@forge/sql';
import type { ReviewCompletionRepository } from '../domain/ports';

interface CountRow {
  readonly total: number;
}

const COUNT_SUBMITTED = `SELECT COUNT(DISTINCT a.assignment_id) AS total FROM answers a
  INNER JOIN assignments s ON s.id = a.assignment_id WHERE s.review_id = ?`;
const COUNT_EXPECTED = `SELECT COUNT(*) AS total FROM assignments
  WHERE review_id = ? AND removed_at IS NULL`;
const COUNT_BY_TYPE = (type: 'SELF' | 'PEER', submitted: boolean): string =>
  submitted
    ? `SELECT COUNT(DISTINCT a.assignment_id) AS total FROM answers a
       INNER JOIN assignments s ON s.id = a.assignment_id
       WHERE s.review_id = ? AND s.type = '${type}'`
    : `SELECT COUNT(*) AS total FROM assignments
       WHERE review_id = ? AND type = '${type}' AND removed_at IS NULL`;

const count = async (statement: string, reviewId: string): Promise<number> => {
  const result = await sql.prepare<CountRow>(statement).bindParams(reviewId).execute();
  return result.rows[0]?.total ?? 0;
};

/** Completion is derived from persisted assignments and answers, never from the UI. */
export const sqlReviewCompletionRepository: ReviewCompletionRepository = {
  countSubmitted: (reviewId) => count(COUNT_SUBMITTED, reviewId),
  countExpected: (reviewId) => count(COUNT_EXPECTED, reviewId),
  countSubmittedByType: async (reviewId, type) => count(COUNT_BY_TYPE(type, true), reviewId),
  countExpectedByType: async (reviewId, type) => count(COUNT_BY_TYPE(type, false), reviewId),
};
