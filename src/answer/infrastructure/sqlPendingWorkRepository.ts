import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { ClosedReviewNoticeView } from '../../shared/types';
import type { PendingWorkRepository } from '../domain/ports';

interface CountRow {
  readonly total: number | string;
}

interface ClosedReviewRow {
  readonly id: string;
  readonly name: string;
}

const COUNT_PENDING = `SELECT COUNT(*) AS total FROM assignments a
  JOIN reviews r ON r.id = a.review_id
  WHERE a.reviewer_id = ? AND a.removed_at IS NULL AND a.status <> 'SUBMITTED'
    AND r.status = 'OPEN' AND (r.is_sample = 0 OR r.created_by = ?)`;

const LIST_UNDISMISSED_CLOSED = `SELECT r.id AS id, r.name AS name FROM reviews r
  WHERE r.status = 'CLOSED' AND r.is_sample = 0
    AND EXISTS (SELECT 1 FROM assignments a WHERE a.review_id = r.id AND a.reviewer_id = ?
      AND a.removed_at IS NULL AND a.status <> 'SUBMITTED')
    AND NOT EXISTS (SELECT 1 FROM closed_review_notices n
      WHERE n.review_id = r.id AND n.account_id = ?)
  ORDER BY r.closed_at DESC`;

// Only for a closed review where the actor left work unsubmitted: no rows for arbitrary ids.
const DISMISS = `INSERT IGNORE INTO closed_review_notices (account_id, review_id, seen_at)
  SELECT ?, r.id, ? FROM reviews r
  WHERE r.id = ? AND r.status = 'CLOSED' AND r.is_sample = 0
    AND EXISTS (SELECT 1 FROM assignments a WHERE a.review_id = r.id AND a.reviewer_id = ?
      AND a.removed_at IS NULL AND a.status <> 'SUBMITTED')`;

export const sqlPendingWorkRepository: PendingWorkRepository = {
  async countPending(reviewerId: string): Promise<number> {
    const result = await sql
      .prepare<CountRow>(COUNT_PENDING)
      .bindParams(reviewerId, reviewerId)
      .execute();
    return Number(result.rows[0]?.total ?? 0);
  },

  async listUndismissedClosedReviews(
    reviewerId: string,
  ): Promise<readonly ClosedReviewNoticeView[]> {
    const result = await sql
      .prepare<ClosedReviewRow>(LIST_UNDISMISSED_CLOSED)
      .bindParams(reviewerId, reviewerId)
      .execute();
    return result.rows.map((row) => ({ reviewId: row.id, reviewName: row.name }));
  },

  async dismissClosedReview(reviewerId: string, reviewId: string, seenAt: string): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(DISMISS)
      .bindParams(reviewerId, seenAt, reviewId, reviewerId)
      .execute();
  },
};
