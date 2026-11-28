import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Question, Review, ReviewStatus } from '../../shared/types';
import type {
  ListReviewsQuery,
  ReviewLaunchRepository,
  ReviewRepository,
} from '../domain/ports';

interface ReviewRow {
  readonly id: string;
  readonly name: string;
  readonly status: ReviewStatus;
  readonly period_from: string;
  readonly period_to: string;
  readonly window_opens: string;
  readonly window_closes: string;
  readonly team_ids: string;
  readonly created_by: string;
  readonly launched_at: string | null;
  readonly closed_at: string | null;
}

interface QuestionRow {
  readonly id: string;
  readonly review_id: string;
  readonly order_index: number;
  readonly title: string;
  readonly help_text: string | null;
  readonly competency: string;
  readonly scale_min: number;
  readonly scale_max: number;
}

const SELECT_REVIEWS = `SELECT id, name, status, period_from, period_to, window_opens,
  window_closes, team_ids, created_by, launched_at, closed_at FROM reviews`;
const SELECT_REVIEW = `${SELECT_REVIEWS} WHERE id = ? LIMIT 1`;
const SELECT_QUESTIONS = `SELECT id, review_id, order_index, title, help_text, competency,
  scale_min, scale_max FROM questions WHERE review_id = ? ORDER BY order_index ASC`;
const UPSERT_REVIEW = `INSERT INTO reviews
  (id, name, status, period_from, period_to, window_opens, window_closes, team_ids, created_by, launched_at, closed_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE name = VALUES(name), period_from = VALUES(period_from),
  period_to = VALUES(period_to), window_opens = VALUES(window_opens),
  window_closes = VALUES(window_closes), team_ids = VALUES(team_ids)`;
const LAUNCH_REVIEW = `UPDATE reviews SET status = 'OPEN', launched_at = ?
  WHERE id = ? AND status = 'DRAFT'`;
const DELETE_QUESTIONS = `DELETE FROM questions WHERE review_id = ?`;
const INSERT_QUESTION = `INSERT INTO questions
  (id, review_id, order_index, title, help_text, competency, scale_min, scale_max)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

const parseTeams = (raw: string): readonly string[] => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string')
      : [];
  } catch {
    return [];
  }
};

const toReview = (row: ReviewRow): Review => ({
  id: row.id,
  name: row.name,
  status: row.status,
  periodFrom: row.period_from,
  periodTo: row.period_to,
  windowOpens: row.window_opens,
  windowCloses: row.window_closes,
  teamIds: parseTeams(row.team_ids),
  createdBy: row.created_by,
  launchedAt: row.launched_at ?? undefined,
  closedAt: row.closed_at ?? undefined,
});

const toQuestion = (row: QuestionRow): Question => ({
  id: row.id,
  reviewId: row.review_id,
  order: row.order_index,
  title: row.title,
  helpText: row.help_text ?? undefined,
  competency: row.competency,
  scaleMin: row.scale_min as Question['scaleMin'],
  scaleMax: row.scale_max as Question['scaleMax'],
});

export const sqlReviewRepository: ReviewRepository = {
  async listReviews(query?: ListReviewsQuery): Promise<readonly Review[]> {
    const statement = query?.status
      ? sql.prepare<ReviewRow>(`${SELECT_REVIEWS} WHERE status = ?`)
      : sql.prepare<ReviewRow>(SELECT_REVIEWS);
    const result = await (query?.status ? statement.bindParams(query.status) : statement).execute();
    return result.rows.map(toReview);
  },

  async getReview(id: string): Promise<Review | null> {
    const result = await sql.prepare<ReviewRow>(SELECT_REVIEW).bindParams(id).execute();
    const row = result.rows[0];
    return row ? toReview(row) : null;
  },

  async saveDraft(review: Review, questions: readonly Question[]): Promise<Review> {
    await sql
      .prepare<UpdateQueryResponse>(UPSERT_REVIEW)
      .bindParams(
        review.id,
        review.name,
        review.status,
        review.periodFrom,
        review.periodTo,
        review.windowOpens,
        review.windowCloses,
        JSON.stringify(review.teamIds),
        review.createdBy,
        review.launchedAt ?? null,
        review.closedAt ?? null,
      )
      .execute();

    await sql.prepare<UpdateQueryResponse>(DELETE_QUESTIONS).bindParams(review.id).execute();
    for (const question of questions) {
      await sql
        .prepare<UpdateQueryResponse>(INSERT_QUESTION)
        .bindParams(
          question.id,
          question.reviewId,
          question.order,
          question.title,
          question.helpText ?? null,
          question.competency,
          question.scaleMin,
          question.scaleMax,
        )
        .execute();
    }
    return review;
  },

  async listQuestions(reviewId: string): Promise<readonly Question[]> {
    const result = await sql.prepare<QuestionRow>(SELECT_QUESTIONS).bindParams(reviewId).execute();
    return result.rows.map(toQuestion);
  },
};

export const sqlReviewLaunchRepository: ReviewLaunchRepository = {
  getReview: (id) => sqlReviewRepository.getReview(id),

  async markLaunched(reviewId, launchedAt): Promise<boolean> {
    const result = await sql
      .prepare<UpdateQueryResponse>(LAUNCH_REVIEW)
      .bindParams(launchedAt, reviewId)
      .execute();
    return result.rows.affectedRows > 0;
  },
};
