import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Review } from '../../shared/types';
import {
  listQuestionsByReviews,
  sqlReviewRepository,
} from '../../review/infrastructure/sqlReviewRepository';
import type { InsightReviewRepository } from '../domain/ports';

const CLOSE_REVIEW = `UPDATE reviews SET status = 'CLOSED', closed_at = ?
  WHERE id = ? AND status = 'OPEN'`;

interface ManagedReviewRow {
  readonly id: string;
}

const SELECT_MANAGED_REVIEW_IDS = `SELECT DISTINCT r.id AS id FROM reviews r
  JOIN participants p ON p.review_id = r.id
  WHERE p.manager_account_id = ? AND r.status IN ('OPEN', 'CLOSED') AND r.is_sample = 0`;

export const sqlInsightReviewRepository: InsightReviewRepository = {
  getReview: (id) => sqlReviewRepository.getReview(id),

  listQuestions: (reviewId) => sqlReviewRepository.listQuestions(reviewId),

  listQuestionsByReviews,

  listReviewsByStatus: (status, samples) => sqlReviewRepository.listReviews({ status, samples }),

  async listReviewsManagedBy(accountId): Promise<readonly Review[]> {
    const managed = await sql
      .prepare<ManagedReviewRow>(SELECT_MANAGED_REVIEW_IDS)
      .bindParams(accountId)
      .execute();
    const ids = new Set(managed.rows.map((row) => row.id));
    if (ids.size === 0) return [];
    const reviews = await sqlReviewRepository.listReviews({ samples: { kind: 'NONE' } });
    return reviews.filter((review) => ids.has(review.id) && review.status !== 'DRAFT');
  },

  async markClosed(reviewId, closedAt): Promise<boolean> {
    const result = await sql
      .prepare<UpdateQueryResponse>(CLOSE_REVIEW)
      .bindParams(closedAt, reviewId)
      .execute();
    return result.rows.affectedRows > 0;
  },
};
