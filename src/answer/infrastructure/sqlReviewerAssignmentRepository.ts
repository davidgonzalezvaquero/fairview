import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Assignment, AssignmentStatus, AssignmentType, PeerLabel } from '../../shared/types';
import type { ReviewerAssignmentRepository } from '../domain/ports';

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
}

const SELECT_ACTIVE = `SELECT id, review_id, reviewee_id, reviewer_id, type, peer_label,
  collaboration_score, reason, status FROM assignments WHERE removed_at IS NULL`;
const SELECT_BY_ID = `${SELECT_ACTIVE} AND id = ? LIMIT 1`;
const SELECT_BY_REVIEWER = `${SELECT_ACTIVE} AND reviewer_id = ?`;
/** SUBMITTED is final: a late autosave must not reopen the assignment. */
const UPDATE_STATUS = `UPDATE assignments SET status = ?
  WHERE id = ? AND status <> 'SUBMITTED' AND removed_at IS NULL`;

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
});

export const sqlReviewerAssignmentRepository: ReviewerAssignmentRepository = {
  async findAssignment(id: string): Promise<Assignment | null> {
    const result = await sql.prepare<AssignmentRow>(SELECT_BY_ID).bindParams(id).execute();
    const row = result.rows[0];
    return row ? toAssignment(row) : null;
  },

  async listByReviewer(reviewerId: string): Promise<readonly Assignment[]> {
    const result = await sql
      .prepare<AssignmentRow>(SELECT_BY_REVIEWER)
      .bindParams(reviewerId)
      .execute();
    return result.rows.map(toAssignment);
  },

  async updateStatus(assignmentId: string, status: AssignmentStatus): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(UPDATE_STATUS)
      .bindParams(status, assignmentId)
      .execute();
  },
};
