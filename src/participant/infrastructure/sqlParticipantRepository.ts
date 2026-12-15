import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Participant } from '../../shared/types';
import type { ParticipantRepository } from '../domain/ports';

interface ParticipantRow {
  readonly review_id: string;
  readonly account_id: string;
  readonly team_id: string;
  readonly manager_account_id: string;
}

const SELECT_PARTICIPANTS = `SELECT review_id, account_id, team_id, manager_account_id
  FROM participants WHERE review_id = ?`;
/**
 * People and managers only change while the review is a Draft (or not stored yet). The
 * condition lives in each statement, so a write that races with Launch changes nothing.
 */
const WHILE_DRAFT = `NOT EXISTS (SELECT 1 FROM reviews WHERE id = ? AND status <> 'DRAFT')`;
const DELETE_PARTICIPANTS = `DELETE FROM participants WHERE review_id = ? AND ${WHILE_DRAFT}`;
const INSERT_PARTICIPANT = `INSERT INTO participants
  (review_id, account_id, team_id, manager_account_id)
  SELECT ?, ?, ?, ? FROM DUAL WHERE ${WHILE_DRAFT}`;

const UPDATE_MANAGER = `UPDATE participants SET manager_account_id = ?
  WHERE review_id = ? AND account_id = ? AND ${WHILE_DRAFT}`;

const toParticipant = (row: ParticipantRow): Participant => ({
  reviewId: row.review_id,
  accountId: row.account_id,
  teamId: row.team_id,
  managerAccountId: row.manager_account_id || undefined,
});

export const sqlParticipantRepository: ParticipantRepository = {
  async replaceParticipants(reviewId: string, participants: readonly Participant[]): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(DELETE_PARTICIPANTS)
      .bindParams(reviewId, reviewId)
      .execute();
    for (const participant of participants) {
      await sql
        .prepare<UpdateQueryResponse>(INSERT_PARTICIPANT)
        .bindParams(
          reviewId,
          participant.accountId,
          participant.teamId,
          participant.managerAccountId ?? '',
          reviewId,
        )
        .execute();
    }
  },

  async listParticipants(reviewId: string): Promise<readonly Participant[]> {
    const result = await sql
      .prepare<ParticipantRow>(SELECT_PARTICIPANTS)
      .bindParams(reviewId)
      .execute();
    return result.rows.map(toParticipant);
  },

  async setManager(reviewId: string, accountId: string, managerAccountId?: string): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(UPDATE_MANAGER)
      .bindParams(managerAccountId ?? '', reviewId, accountId, reviewId)
      .execute();
  },
};
