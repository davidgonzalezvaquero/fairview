import { sql } from '@forge/sql';
import type { AssignmentType } from '../../shared/types';
import type { ReviewCompletionRepository } from '../domain/ports';

interface CountRow {
  readonly total: number;
}

const COUNT_SUBMITTED = `SELECT COUNT(*) AS total FROM assignments
  WHERE review_id = ? AND status = 'SUBMITTED' AND removed_at IS NULL`;
const COUNT_EXPECTED = `SELECT COUNT(*) AS total FROM assignments
  WHERE review_id = ? AND removed_at IS NULL`;
const COUNT_BY_TYPE = (type: AssignmentType, submitted: boolean): string =>
  `${submitted ? COUNT_SUBMITTED : COUNT_EXPECTED} AND type = '${type}'`;

const count = async (statement: string, reviewId: string): Promise<number> => {
  const result = await sql.prepare<CountRow>(statement).bindParams(reviewId).execute();
  return result.rows[0]?.total ?? 0;
};

/** Completion is derived from persisted assignment status, never from the UI. */
export const sqlReviewCompletionRepository: ReviewCompletionRepository = {
  countSubmitted: (reviewId) => count(COUNT_SUBMITTED, reviewId),
  countExpected: (reviewId) => count(COUNT_EXPECTED, reviewId),
  countSubmittedByType: async (reviewId, type) => count(COUNT_BY_TYPE(type, true), reviewId),
  countExpectedByType: async (reviewId, type) => count(COUNT_BY_TYPE(type, false), reviewId),
};
