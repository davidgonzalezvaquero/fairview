import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { PersonSummary } from '../../shared/types';
import type { PersonSummaryRepository } from '../domain/ports';

interface SummaryRow {
  readonly review_id: string;
  readonly account_id: string;
  readonly strengths: string;
  readonly where_to_grow: string;
  readonly context: string;
  readonly generated_at: string;
}

const SELECT_SUMMARY = `SELECT review_id, account_id, strengths, where_to_grow, context, generated_at
  FROM person_summaries WHERE review_id = ? AND account_id = ? LIMIT 1`;
const SELECT_SUMMARIZED = `SELECT account_id FROM person_summaries WHERE review_id = ?`;
/** The no-op update keeps the first stored summary without hiding other errors. */
const INSERT_SUMMARY = `INSERT INTO person_summaries
  (review_id, account_id, strengths, where_to_grow, context, generated_at)
  VALUES (?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE review_id = review_id`;

const toSummary = (row: SummaryRow): PersonSummary => ({
  reviewId: row.review_id,
  accountId: row.account_id,
  strengths: row.strengths,
  whereToGrow: row.where_to_grow,
  context: row.context,
  generatedAt: row.generated_at,
});

export const sqlPersonSummaryRepository: PersonSummaryRepository = {
  async findSummary(reviewId, accountId): Promise<PersonSummary | null> {
    const result = await sql
      .prepare<SummaryRow>(SELECT_SUMMARY)
      .bindParams(reviewId, accountId)
      .execute();
    const row = result.rows[0];
    return row ? toSummary(row) : null;
  },

  async listSummarizedAccountIds(reviewId): Promise<readonly string[]> {
    const result = await sql
      .prepare<Pick<SummaryRow, 'account_id'>>(SELECT_SUMMARIZED)
      .bindParams(reviewId)
      .execute();
    return result.rows.map((row) => row.account_id);
  },

  async saveSummary(summary): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(INSERT_SUMMARY)
      .bindParams(
        summary.reviewId,
        summary.accountId,
        summary.strengths,
        summary.whereToGrow,
        summary.context,
        summary.generatedAt,
      )
      .execute();
  },
};
