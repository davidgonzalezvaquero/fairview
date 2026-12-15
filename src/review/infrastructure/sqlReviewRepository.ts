import { sql, type UpdateQueryResponse } from '@forge/sql';
import { inClause } from '../../shared/infrastructure/sql/inClause';
import type { Question, Review, ReviewStatus } from '../../shared/types';
import type {
  CompetencyRepository,
  ListReviewsQuery,
  ReviewDeleteRepository,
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
  readonly is_sample: number | boolean;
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
  window_closes, team_ids, created_by, launched_at, closed_at, is_sample FROM reviews`;
const SELECT_REVIEW = `${SELECT_REVIEWS} WHERE id = ? LIMIT 1`;
const QUESTION_COLUMNS =
  'id, review_id, order_index, title, help_text, competency, scale_min, scale_max';
const SELECT_QUESTIONS = `SELECT ${QUESTION_COLUMNS} FROM questions
  WHERE review_id = ? ORDER BY order_index ASC`;
/** Each Draft write carries this condition, so one that races with Launch changes nothing. */
const WHILE_DRAFT = `NOT EXISTS (SELECT 1 FROM reviews WHERE id = ? AND status <> 'DRAFT')`;
const DRAFT_ONLY = (column: string): string =>
  `${column} = IF(status = 'DRAFT', VALUES(${column}), ${column})`;
const UPSERT_REVIEW = `INSERT INTO reviews
  (id, name, status, period_from, period_to, window_opens, window_closes, team_ids, created_by, launched_at, closed_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE ${[
    'name',
    'period_from',
    'period_to',
    'window_opens',
    'window_closes',
    'team_ids',
  ]
    .map(DRAFT_ONLY)
    .join(', ')}`;
/**
 * Draft -> Open in one statement, and only with a complete set: at least one question, and
 * people and Self assignments matching one to one (Self rows are written last). A launch
 * that lands in the middle of a Draft save therefore fails instead of opening half a review.
 */
const LAUNCH_REVIEW = `UPDATE reviews SET status = 'OPEN', launched_at = ?
  WHERE id = ? AND status = 'DRAFT'
  AND EXISTS (SELECT 1 FROM questions WHERE review_id = ?)
  AND (SELECT COUNT(*) FROM participants WHERE review_id = ?) > 0
  AND (SELECT COUNT(*) FROM participants WHERE review_id = ?) =
      (SELECT COUNT(*) FROM assignments
        WHERE review_id = ? AND type = 'SELF' AND removed_at IS NULL)
  AND NOT EXISTS (SELECT 1 FROM participants p WHERE p.review_id = ?
    AND NOT EXISTS (SELECT 1 FROM assignments a WHERE a.review_id = p.review_id
      AND a.reviewee_id = p.account_id AND a.type = 'SELF' AND a.removed_at IS NULL))`;
/** Every placeholder of LAUNCH_REVIEW after `launched_at` is the review id. */
const LAUNCH_REVIEW_ID_PLACEHOLDERS = LAUNCH_REVIEW.split('?').length - 2;
const DELETE_QUESTIONS = `DELETE FROM questions WHERE review_id = ? AND ${WHILE_DRAFT}`;
const INSERT_QUESTION = `INSERT INTO questions
  (id, review_id, order_index, title, help_text, competency, scale_min, scale_max)
  SELECT ?, ?, ?, ?, ?, ?, ?, ? FROM DUAL WHERE ${WHILE_DRAFT}`;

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
  isSample: Boolean(Number(row.is_sample)),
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
  async listReviews(query: ListReviewsQuery): Promise<readonly Review[]> {
    const conditions: string[] = [];
    const params: string[] = [];
    if (query.status) {
      conditions.push('status = ?');
      params.push(query.status);
    }
    if (query.samples.kind === 'NONE') {
      conditions.push('is_sample = 0');
    } else if (query.samples.kind === 'OWNED_BY') {
      conditions.push('(is_sample = 0 OR created_by = ?)');
      params.push(query.samples.accountId);
    }
    const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
    const statement = sql.prepare<ReviewRow>(`${SELECT_REVIEWS}${where}`);
    const result = await (
      params.length > 0 ? statement.bindParams(...params) : statement
    ).execute();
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

    await sql
      .prepare<UpdateQueryResponse>(DELETE_QUESTIONS)
      .bindParams(review.id, review.id)
      .execute();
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
          review.id,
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

/** One query for every review, never one per review. A review without questions maps to `[]`. */
export const listQuestionsByReviews = async (
  reviewIds: readonly string[],
): Promise<ReadonlyMap<string, readonly Question[]>> => {
  const unique = [...new Set(reviewIds)];
  const grouped = new Map<string, Question[]>(unique.map((id) => [id, []]));
  if (unique.length === 0) return grouped;
  const result = await sql
    .prepare<QuestionRow>(
      `SELECT ${QUESTION_COLUMNS}
      FROM questions WHERE review_id IN ${inClause(unique.length)}
      ORDER BY review_id ASC, order_index ASC`,
    )
    .bindParams(...unique)
    .execute();
  for (const row of result.rows) grouped.get(row.review_id)?.push(toQuestion(row));
  return grouped;
};

/**
 * One DELETE per table, children first, each guarded by "still DRAFT" so a delete that races
 * with a launch removes nothing. Answers and evidence hang from assignments, not from the review.
 */
const DRAFT_ASSIGNMENT_IDS = `SELECT id FROM assignments WHERE review_id = ? AND ${WHILE_DRAFT}`;
const DELETE_REVIEW_STATEMENTS: readonly string[] = [
  `DELETE FROM evidence WHERE answer_id IN
    (SELECT id FROM answers WHERE assignment_id IN (${DRAFT_ASSIGNMENT_IDS}))`,
  `DELETE FROM answers WHERE assignment_id IN (${DRAFT_ASSIGNMENT_IDS})`,
  `DELETE FROM assignments WHERE review_id = ? AND ${WHILE_DRAFT}`,
  `DELETE FROM participants WHERE review_id = ? AND ${WHILE_DRAFT}`,
  `DELETE FROM questions WHERE review_id = ? AND ${WHILE_DRAFT}`,
  `DELETE FROM person_summaries WHERE review_id = ? AND ${WHILE_DRAFT}`,
  `DELETE FROM review_themes WHERE review_id = ? AND ${WHILE_DRAFT}`,
];
const DELETE_DRAFT_REVIEW = `DELETE FROM reviews WHERE id = ? AND status = 'DRAFT'`;

export const sqlReviewDeleteRepository: ReviewDeleteRepository = {
  getReview: (id) => sqlReviewRepository.getReview(id),

  async deleteDraft(reviewId): Promise<boolean> {
    for (const statement of DELETE_REVIEW_STATEMENTS) {
      // Each placeholder pair is (review id, review id) for the guard.
      const placeholders = statement.split('?').length - 1;
      await sql
        .prepare<UpdateQueryResponse>(statement)
        .bindParams(...Array<string>(placeholders).fill(reviewId))
        .execute();
    }
    const result = await sql
      .prepare<UpdateQueryResponse>(DELETE_DRAFT_REVIEW)
      .bindParams(reviewId)
      .execute();
    return result.rows.affectedRows > 0;
  },
};

export const sqlReviewLaunchRepository: ReviewLaunchRepository = {
  getReview: (id) => sqlReviewRepository.getReview(id),

  async markLaunched(reviewId, launchedAt): Promise<boolean> {
    const result = await sql
      .prepare<UpdateQueryResponse>(LAUNCH_REVIEW)
      .bindParams(launchedAt, ...Array<string>(LAUNCH_REVIEW_ID_PLACEHOLDERS).fill(reviewId))
      .execute();
    return result.rows.affectedRows > 0;
  },
};

interface CompetencyRow {
  readonly competency: string;
}

export const sqlCompetencyRepository: CompetencyRepository = {
  async listUsedCompetencies(): Promise<readonly string[]> {
    const result = await sql
      .prepare<CompetencyRow>('SELECT DISTINCT competency FROM questions')
      .execute();
    return result.rows.map((row) => row.competency);
  },
};
