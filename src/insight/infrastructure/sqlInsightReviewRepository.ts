import { sql, type UpdateQueryResponse } from '@forge/sql';
import { sqlReviewRepository } from '../../review/infrastructure/sqlReviewRepository';
import type { InsightReviewRepository } from '../domain/ports';

const CLOSE_REVIEW = `UPDATE reviews SET status = 'CLOSED', closed_at = ?
  WHERE id = ? AND status = 'OPEN'`;

export const sqlInsightReviewRepository: InsightReviewRepository = {
  getReview: (id) => sqlReviewRepository.getReview(id),

  listQuestions: (reviewId) => sqlReviewRepository.listQuestions(reviewId),

  listReviewsByStatus: (status) => sqlReviewRepository.listReviews({ status }),

  async markClosed(reviewId, closedAt): Promise<boolean> {
    const result = await sql
      .prepare<UpdateQueryResponse>(CLOSE_REVIEW)
      .bindParams(closedAt, reviewId)
      .execute();
    return result.rows.affectedRows > 0;
  },
};
