import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Assignment, AssignmentStatus, AssignmentType, PeerLabel } from '../../shared/types';
import type { AssignmentRepository } from '../domain/ports';

interface AssignmentRow {
  readonly id: string;
  readonly review_id: string;
  readonly reviewee_id: string;
  readonly reviewer_id: string;
  readonly type: AssignmentType;
  readonly peer_label: PeerLabel | null;
  readonly collaboration_score: number | null;
  readonly reason: string | null;
  readonly status: AssignmentStatus;
  readonly removed_at: string | null;
}

const SELECT_ASSIGNMENTS = `SELECT id, review_id, reviewee_id, reviewer_id, type, peer_label,
  collaboration_score, reason, status, removed_at FROM assignments`;
/**
 * Assignments are only rewritten while the review is a Draft (or not stored yet). The
 * condition lives in each statement, so a write that races with Launch changes nothing.
 */
const WHILE_DRAFT = `NOT EXISTS (SELECT 1 FROM reviews WHERE id = ? AND status <> 'DRAFT')`;
const DELETE_ASSIGNMENTS = `DELETE FROM assignments WHERE review_id = ? AND ${WHILE_DRAFT}`;
const INSERT_ASSIGNMENT = `INSERT INTO assignments
  (id, review_id, reviewee_id, reviewer_id, type, peer_label, collaboration_score, reason, status, removed_at)
  SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM DUAL WHERE ${WHILE_DRAFT}`;
const SELECT_ASSIGNMENT = `${SELECT_ASSIGNMENTS} WHERE id = ? LIMIT 1`;
const SELECT_SELF_REVIEWEES = `SELECT reviewee_id FROM assignments
  WHERE review_id = ? AND type = 'SELF' AND removed_at IS NULL`;
const SELECT_SELF_STATUSES = `SELECT reviewee_id, status FROM assignments
  WHERE review_id = ? AND type = 'SELF' AND removed_at IS NULL`;
const SELECT_SUBMITTED_SELF_REVIEWEES = `${SELECT_SELF_REVIEWEES} AND status = 'SUBMITTED'`;
const SOFT_DELETE_PEER = `UPDATE assignments SET removed_at = ? WHERE id = ? AND type = 'PEER'
  AND review_id IN (SELECT id FROM reviews WHERE status = 'DRAFT')`;

const toAssignment = (row: AssignmentRow): Assignment => ({
  id: row.id,
  reviewId: row.review_id,
  revieweeId: row.reviewee_id,
  reviewerId: row.reviewer_id,
  type: row.type,
  peerLabel: row.peer_label ?? undefined,
  collaborationScore: row.collaboration_score ?? undefined,
  reason: row.reason ?? undefined,
  status: row.status,
  removedAt: row.removed_at ?? undefined,
});

export const sqlAssignmentRepository: AssignmentRepository = {
  async replaceAssignments(reviewId: string, assignments: readonly Assignment[]): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(DELETE_ASSIGNMENTS)
      .bindParams(reviewId, reviewId)
      .execute();
    for (const assignment of assignments) {
      await sql
        .prepare<UpdateQueryResponse>(INSERT_ASSIGNMENT)
        .bindParams(
          assignment.id,
          assignment.reviewId,
          assignment.revieweeId,
          assignment.reviewerId,
          assignment.type,
          assignment.peerLabel ?? null,
          assignment.collaborationScore ?? null,
          assignment.reason ?? null,
          assignment.status,
          assignment.removedAt ?? null,
          reviewId,
        )
        .execute();
    }
  },

  async listSelfRevieweeIds(reviewId: string): Promise<readonly string[]> {
    const result = await sql
      .prepare<Pick<AssignmentRow, 'reviewee_id'>>(SELECT_SELF_REVIEWEES)
      .bindParams(reviewId)
      .execute();
    return result.rows.map((row) => row.reviewee_id);
  },

  async listSubmittedSelfRevieweeIds(reviewId: string): Promise<readonly string[]> {
    const result = await sql
      .prepare<Pick<AssignmentRow, 'reviewee_id'>>(SELECT_SUBMITTED_SELF_REVIEWEES)
      .bindParams(reviewId)
      .execute();
    return result.rows.map((row) => row.reviewee_id);
  },

  async listSelfStatuses(reviewId: string): Promise<ReadonlyMap<string, AssignmentStatus>> {
    const result = await sql
      .prepare<Pick<AssignmentRow, 'reviewee_id' | 'status'>>(SELECT_SELF_STATUSES)
      .bindParams(reviewId)
      .execute();
    return new Map(result.rows.map((row) => [row.reviewee_id, row.status]));
  },

  async findAssignment(id: string): Promise<Assignment | null> {
    const result = await sql.prepare<AssignmentRow>(SELECT_ASSIGNMENT).bindParams(id).execute();
    const row = result.rows[0];
    return row ? toAssignment(row) : null;
  },

  async listActivePeers(reviewId: string): Promise<readonly Assignment[]> {
    const statement = sql.prepare<AssignmentRow>(
      `${SELECT_ASSIGNMENTS} WHERE review_id = ? AND type = 'PEER' AND removed_at IS NULL`,
    );
    const result = await statement.bindParams(reviewId).execute();
    return result.rows.map(toAssignment);
  },

  async removePeer(id: string): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(SOFT_DELETE_PEER)
      .bindParams(new Date().toISOString(), id)
      .execute();
  },
};
