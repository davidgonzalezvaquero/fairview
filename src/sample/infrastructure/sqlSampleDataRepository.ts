import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { SampleDataRepository, SampleDataSet } from '../domain/ports';
import { inClause } from '../../shared/infrastructure/sql/inClause';

/** Rows per multi-row INSERT. */
export const INSERT_BATCH_SIZE = 200;

type SqlValue = string | number | null;

interface CountRow {
  readonly total: number | string;
}

const SAMPLE_REVIEW_IDS = `SELECT id FROM reviews WHERE is_sample = 1`;
const reviewIdsIn = (count: number): string =>
  `SELECT id FROM reviews WHERE is_sample = 1 AND id IN ${inClause(count)}`;

/**
 * Children first, `reviews` last: if a delete fails halfway, the samples are still
 * identifiable and Remove can be retried. Answers and evidence hang from assignments.
 * The number of statements is fixed: it never depends on how many samples exist.
 */
const deleteStatements = (reviewIds: string): readonly string[] => {
  const assignmentIds = `SELECT id FROM assignments WHERE review_id IN (${reviewIds})`;
  return [
    `DELETE FROM evidence WHERE answer_id IN
      (SELECT id FROM answers WHERE assignment_id IN (${assignmentIds}))`,
    `DELETE FROM answers WHERE assignment_id IN (${assignmentIds})`,
    `DELETE FROM assignments WHERE review_id IN (${reviewIds})`,
    `DELETE FROM participants WHERE review_id IN (${reviewIds})`,
    `DELETE FROM questions WHERE review_id IN (${reviewIds})`,
    `DELETE FROM person_summaries WHERE review_id IN (${reviewIds})`,
    `DELETE FROM review_themes WHERE review_id IN (${reviewIds})`,
    `DELETE FROM closed_review_notices WHERE review_id IN (${reviewIds})`,
    `DELETE FROM reviews WHERE id IN (${reviewIds})`,
  ];
};

const COUNT_SAMPLES = `SELECT COUNT(*) AS total FROM reviews WHERE is_sample = 1`;

/** Runs the statements one after another. Each `?` list in a statement takes all `params`. */
const runStatements = async (
  statements: readonly string[],
  params: readonly string[],
): Promise<void> => {
  for (const statement of statements) {
    const placeholders = statement.split('?').length - 1;
    const copies = params.length === 0 ? 0 : placeholders / params.length;
    const bound = Array.from({ length: copies }, () => params).flat();
    const prepared = sql.prepare<UpdateQueryResponse>(statement);
    await (bound.length > 0 ? prepared.bindParams(...bound) : prepared).execute();
  }
};

/** One INSERT per batch of rows, run one after another; never one query per row. */
const insertRows = async (
  table: string,
  columns: readonly string[],
  rows: readonly (readonly SqlValue[])[],
): Promise<void> => {
  const rowPlaceholder = inClause(columns.length);
  for (let start = 0; start < rows.length; start += INSERT_BATCH_SIZE) {
    const batch = rows.slice(start, start + INSERT_BATCH_SIZE);
    const statement = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${batch
      .map(() => rowPlaceholder)
      .join(', ')}`;
    await sql
      .prepare<UpdateQueryResponse>(statement)
      .bindParams(...batch.flat())
      .execute();
  }
};

const countSampleReviews = async (): Promise<number> => {
  const result = await sql.prepare<CountRow>(COUNT_SAMPLES).execute();
  return Number(result.rows[0]?.total ?? 0);
};

export const sqlSampleDataRepository: SampleDataRepository = {
  async insertSet(set: SampleDataSet): Promise<void> {
    // reviews first, so a failed Add can always be compensated by id.
    await insertRows(
      'reviews',
      [
        'id',
        'name',
        'status',
        'period_from',
        'period_to',
        'window_opens',
        'window_closes',
        'team_ids',
        'created_by',
        'launched_at',
        'closed_at',
        'is_sample',
      ],
      set.reviews.map((r) => [
        r.id,
        r.name,
        r.status,
        r.periodFrom,
        r.periodTo,
        r.windowOpens,
        r.windowCloses,
        JSON.stringify(r.teamIds),
        r.createdBy,
        r.launchedAt ?? null,
        r.closedAt ?? null,
        1,
      ]),
    );
    await insertRows(
      'questions',
      [
        'id',
        'review_id',
        'order_index',
        'title',
        'help_text',
        'competency',
        'scale_min',
        'scale_max',
      ],
      set.questions.map((q) => [
        q.id,
        q.reviewId,
        q.order,
        q.title,
        q.helpText ?? null,
        q.competency,
        q.scaleMin,
        q.scaleMax,
      ]),
    );
    await insertRows(
      'participants',
      ['review_id', 'account_id', 'team_id', 'manager_account_id'],
      set.participants.map((p) => [p.reviewId, p.accountId, p.teamId, p.managerAccountId ?? '']),
    );
    await insertRows(
      'assignments',
      [
        'id',
        'review_id',
        'reviewee_id',
        'reviewer_id',
        'type',
        'peer_label',
        'collaboration_score',
        'reason',
        'status',
        'removed_at',
      ],
      set.assignments.map((a) => [
        a.id,
        a.reviewId,
        a.revieweeId,
        a.reviewerId,
        a.type,
        a.peerLabel ?? null,
        a.collaborationScore ?? null,
        a.reason ?? null,
        a.status,
        a.removedAt ?? null,
      ]),
    );
    await insertRows(
      'answers',
      ['id', 'assignment_id', 'question_id', 'rating', 'comment', 'updated_at'],
      set.answers.map((a) => [
        a.id,
        a.assignmentId,
        a.questionId,
        a.rating,
        a.comment ?? null,
        a.updatedAt,
      ]),
    );
    await insertRows(
      'evidence',
      ['id', 'answer_id', 'type', 'external_id', 'title', 'url', 'suggested_by_rovo'],
      set.evidence.map((e) => [
        e.id,
        e.answerId,
        e.type,
        e.externalId ?? null,
        e.title,
        e.url,
        e.suggestedByRovo ? 1 : 0,
      ]),
    );
  },

  countSampleReviews,

  async removeAll(): Promise<number> {
    const removed = await countSampleReviews();
    if (removed === 0) return 0;
    await runStatements(deleteStatements(SAMPLE_REVIEW_IDS), []);
    return removed;
  },

  async removeByIds(reviewIds: readonly string[]): Promise<void> {
    if (reviewIds.length === 0) return;
    await runStatements(deleteStatements(reviewIdsIn(reviewIds.length)), reviewIds);
  },
};
