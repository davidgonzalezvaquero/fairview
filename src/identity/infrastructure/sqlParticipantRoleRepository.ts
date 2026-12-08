import { sql } from '@forge/sql';
import type { AppRole } from '../../shared/types';
import type { ParticipantRoleRepository } from '../domain/ports';

// D-07: a sample review loaded by someone else gives no role, so loading sample data for a
// team does not give every member the My reviews / My results menu.
const FIND_AS_PARTICIPANT = `SELECT 1 AS marker FROM participants p
  JOIN reviews r ON r.id = p.review_id
  WHERE p.account_id = ? AND (r.is_sample = 0 OR r.created_by = ?) LIMIT 1`;
// A Draft is not a launched review: managing someone there gives no Insights yet.
const FIND_AS_MANAGER = `SELECT 1 AS marker FROM participants p
  JOIN reviews r ON r.id = p.review_id
  WHERE p.manager_account_id = ? AND r.status <> 'DRAFT'
    AND (r.is_sample = 0 OR r.created_by = ?) LIMIT 1`;

interface MarkerRow {
  readonly marker: number;
}

export const sqlParticipantRoleRepository: ParticipantRoleRepository = {
  async findRoles(accountId: string): Promise<readonly AppRole[]> {
    const [asParticipant, asManager] = await Promise.all([
      sql.prepare<MarkerRow>(FIND_AS_PARTICIPANT).bindParams(accountId, accountId).execute(),
      sql.prepare<MarkerRow>(FIND_AS_MANAGER).bindParams(accountId, accountId).execute(),
    ]);

    const roles: AppRole[] = [];
    if (asParticipant.rows.length > 0) {
      roles.push('PARTICIPANT');
    }
    if (asManager.rows.length > 0) {
      roles.push('MANAGER');
    }
    return roles;
  },
};
