import { sql } from '@forge/sql';
import type { Participant } from '../../shared/types';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import type { ParticipantListReader } from '../domain/ports';
import { inClause } from '../../shared/infrastructure/sql/inClause';

interface ParticipantRow {
  readonly review_id: string;
  readonly account_id: string;
  readonly team_id: string;
  readonly manager_account_id: string;
}

const selectParticipants = (count: number): string =>
  `SELECT review_id, account_id, team_id, manager_account_id FROM participants
  WHERE review_id IN ${inClause(count)}`;

/** One query for every review. A review without participants has an empty list. */
export const listParticipantsByReviews = async (
  reviewIds: readonly string[],
): Promise<ReadonlyMap<string, readonly Participant[]>> => {
  const unique = [...new Set(reviewIds)];
  const grouped = new Map<string, Participant[]>(unique.map((id) => [id, []]));
  if (unique.length === 0) return grouped;
  const result = await sql
    .prepare<ParticipantRow>(selectParticipants(unique.length))
    .bindParams(...unique)
    .execute();
  for (const row of result.rows) {
    grouped.get(row.review_id)?.push({
      reviewId: row.review_id,
      accountId: row.account_id,
      teamId: row.team_id,
      managerAccountId: row.manager_account_id || undefined,
    });
  }
  return grouped;
};

export const sqlParticipantListReader: ParticipantListReader = {
  listParticipants: (reviewId) => sqlParticipantRepository.listParticipants(reviewId),
  listParticipantsByReviews,
};
