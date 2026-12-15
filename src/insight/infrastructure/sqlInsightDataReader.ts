import { sql } from '@forge/sql';
import { sqlEvidenceRepository } from '../../evidence/infrastructure/sqlEvidenceRepository';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import type {
  Assignment,
  AssignmentStatus,
  AssignmentType,
  Evidence,
  PeerLabel,
  Rating,
} from '../../shared/types';
import type { InsightAnswer, ReviewInsightData } from '../domain/entities';
import type { InsightDataReader } from '../domain/ports';
import { inClause } from '../../shared/infrastructure/sql/inClause';
import { listParticipantsByReviews } from './sqlParticipantListReader';

interface AssignmentRow {
  readonly id: string;
  readonly review_id: string;
  readonly reviewee_id: string;
  readonly reviewer_id: string;
  readonly type: AssignmentType;
  readonly peer_label: PeerLabel | null;
  readonly status: AssignmentStatus;
}

interface AnswerRow {
  readonly id: string;
  readonly assignment_id: string;
  readonly question_id: string;
  readonly rating: Rating;
  readonly comment: string | null;
  readonly updated_at: string;
}

const SELECT_ACTIVE_ASSIGNMENTS = `SELECT id, review_id, reviewee_id, reviewer_id, type, peer_label,
  status FROM assignments WHERE review_id = ? AND removed_at IS NULL`;
const SELECT_SUBMITTED_ANSWERS = `SELECT a.id, a.assignment_id, a.question_id, a.rating, a.comment,
  a.updated_at FROM answers a INNER JOIN assignments s ON s.id = a.assignment_id
  WHERE s.review_id = ? AND s.status = 'SUBMITTED' AND s.removed_at IS NULL`;
/** Only `answer_id`: evidence items are never loaded for insights (D-03). */
const SELECT_ANSWERS_WITH_EVIDENCE = `SELECT DISTINCT e.answer_id FROM evidence e
  INNER JOIN answers a ON a.id = e.answer_id
  INNER JOIN assignments s ON s.id = a.assignment_id
  WHERE s.review_id = ? AND s.status = 'SUBMITTED' AND s.removed_at IS NULL`;
const selectActiveAssignmentsIn = (
  count: number,
): string => `SELECT id, review_id, reviewee_id, reviewer_id, type,
  peer_label, status FROM assignments WHERE review_id IN ${inClause(count)} AND removed_at IS NULL`;
const selectSubmittedAnswersIn = (
  count: number,
): string => `SELECT a.id, a.assignment_id, a.question_id, a.rating,
  a.comment, a.updated_at, s.review_id AS review_id FROM answers a INNER JOIN assignments s ON s.id = a.assignment_id
  WHERE s.review_id IN ${inClause(count)} AND s.status = 'SUBMITTED' AND s.removed_at IS NULL`;
/** Only `answer_id`: evidence items are never loaded for insights (D-03). */
const selectAnswersWithEvidenceIn = (count: number): string => `SELECT e.answer_id FROM evidence e
  INNER JOIN answers a ON a.id = e.answer_id
  INNER JOIN assignments s ON s.id = a.assignment_id
  WHERE s.review_id IN ${inClause(count)} AND s.status = 'SUBMITTED' AND s.removed_at IS NULL
  GROUP BY e.answer_id`;
const SELECT_SUBMITTED_SELF = `SELECT id FROM assignments WHERE review_id = ? AND reviewee_id = ?
  AND type = 'SELF' AND status = 'SUBMITTED' AND removed_at IS NULL LIMIT 1`;
/** Counts only: no evidence column nor reviewer is selected (D-03). */
const COUNT_PEER_EVIDENCE = `SELECT COUNT(*) AS items FROM evidence e
  INNER JOIN answers a ON a.id = e.answer_id
  INNER JOIN assignments s ON s.id = a.assignment_id
  WHERE s.review_id = ? AND s.reviewee_id = ? AND s.type = 'PEER' AND s.status = 'SUBMITTED'
  AND s.removed_at IS NULL`;
const SELECT_ANSWER_IDS = `SELECT id FROM answers WHERE assignment_id = ?`;

const toAssignment = (row: AssignmentRow): Assignment => ({
  id: row.id,
  reviewId: row.review_id,
  revieweeId: row.reviewee_id,
  reviewerId: row.reviewer_id,
  type: row.type,
  peerLabel: row.peer_label ?? undefined,
  status: row.status,
});

const toInsightAnswer = (
  row: AnswerRow,
  evidencedAnswerIds: ReadonlySet<string>,
): InsightAnswer => ({
  id: row.id,
  assignmentId: row.assignment_id,
  questionId: row.question_id,
  rating: row.rating,
  comment: row.comment ?? undefined,
  updatedAt: row.updated_at,
  hasEvidence: evidencedAnswerIds.has(row.id),
});

const listActiveAssignments = async (reviewId: string): Promise<readonly Assignment[]> => {
  const result = await sql
    .prepare<AssignmentRow>(SELECT_ACTIVE_ASSIGNMENTS)
    .bindParams(reviewId)
    .execute();
  return result.rows.map(toAssignment);
};

const listSubmittedAnswers = async (reviewId: string): Promise<readonly InsightAnswer[]> => {
  const [answers, withEvidence] = await Promise.all([
    sql.prepare<AnswerRow>(SELECT_SUBMITTED_ANSWERS).bindParams(reviewId).execute(),
    sql
      .prepare<{ readonly answer_id: string }>(SELECT_ANSWERS_WITH_EVIDENCE)
      .bindParams(reviewId)
      .execute(),
  ]);
  const evidenced = new Set(withEvidence.rows.map((row) => row.answer_id));
  return answers.rows.map((row) => toInsightAnswer(row, evidenced));
};

interface BatchAnswerRow extends AnswerRow {
  readonly review_id: string;
}

/** One query per table for every review: assignments, answers, evidence presence, participants. */
const loadReviewsData = async (
  reviewIds: readonly string[],
): Promise<ReadonlyMap<string, ReviewInsightData>> => {
  const ids = [...new Set(reviewIds)];
  if (ids.length === 0) return new Map();
  const [participants, assignments, answers, withEvidence] = await Promise.all([
    listParticipantsByReviews(ids),
    sql
      .prepare<AssignmentRow>(selectActiveAssignmentsIn(ids.length))
      .bindParams(...ids)
      .execute(),
    sql
      .prepare<BatchAnswerRow>(selectSubmittedAnswersIn(ids.length))
      .bindParams(...ids)
      .execute(),
    sql
      .prepare<{ readonly answer_id: string }>(selectAnswersWithEvidenceIn(ids.length))
      .bindParams(...ids)
      .execute(),
  ]);
  const evidenced = new Set(withEvidence.rows.map((row) => row.answer_id));
  const assignmentsOf = new Map<string, Assignment[]>(ids.map((id) => [id, []]));
  for (const row of assignments.rows) assignmentsOf.get(row.review_id)?.push(toAssignment(row));
  const answersOf = new Map<string, InsightAnswer[]>(ids.map((id) => [id, []]));
  for (const row of answers.rows) {
    answersOf.get(row.review_id)?.push(toInsightAnswer(row, evidenced));
  }
  return new Map(
    ids.map((id) => [
      id,
      {
        participants: participants.get(id) ?? [],
        assignments: assignmentsOf.get(id) ?? [],
        answers: answersOf.get(id) ?? [],
      },
    ]),
  );
};

export const sqlInsightDataReader: InsightDataReader = {
  loadReviewsData,

  async loadReviewData(reviewId): Promise<ReviewInsightData> {
    const [participants, assignments, answers] = await Promise.all([
      sqlParticipantRepository.listParticipants(reviewId),
      listActiveAssignments(reviewId),
      listSubmittedAnswers(reviewId),
    ]);
    return { participants, assignments, answers };
  },

  async countPeerEvidenceItems(reviewId, revieweeId): Promise<number> {
    const result = await sql
      .prepare<{ readonly items: number | string }>(COUNT_PEER_EVIDENCE)
      .bindParams(reviewId, revieweeId)
      .execute();
    return Number(result.rows[0]?.items ?? 0);
  },

  async listSelfEvidence(reviewId, revieweeId): Promise<readonly Evidence[]> {
    const self = await sql
      .prepare<{ readonly id: string }>(SELECT_SUBMITTED_SELF)
      .bindParams(reviewId, revieweeId)
      .execute();
    const assignmentId = self.rows[0]?.id;
    if (!assignmentId) return [];
    const answers = await sql
      .prepare<{ readonly id: string }>(SELECT_ANSWER_IDS)
      .bindParams(assignmentId)
      .execute();
    // The evidence repository runs no query for an empty list.
    return sqlEvidenceRepository.listByAnswerIds(answers.rows.map((row) => row.id));
  },
};
