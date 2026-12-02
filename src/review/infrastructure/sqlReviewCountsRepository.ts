import { sql } from '@forge/sql';
import type { AssignmentStatus, AssignmentType } from '../../shared/types';
import type { ReviewCounts, ReviewCountsRepository } from '../domain/ports';

interface PeopleRow {
  readonly review_id: string;
  readonly total: number | string;
}

interface AssignmentRow extends PeopleRow {
  readonly type: AssignmentType;
  readonly status: AssignmentStatus;
}

const placeholders = (count: number): string => Array.from({ length: count }, () => '?').join(', ');

/** Only persisted participants: listing never depends on the team directory. */
const COUNT_PEOPLE = (count: number): string => `SELECT review_id, COUNT(*) AS total
  FROM participants WHERE review_id IN (${placeholders(count)})
  GROUP BY review_id`;

/** Completion comes from the persisted assignment status, never from the UI or the answers. */
const COUNT_ASSIGNMENTS = (
  count: number,
): string => `SELECT review_id, type, status, COUNT(*) AS total
  FROM assignments WHERE review_id IN (${placeholders(count)}) AND removed_at IS NULL
  GROUP BY review_id, type, status`;

const ZERO: ReviewCounts = {
  peopleCount: 0,
  submittedSelf: 0,
  expectedSelf: 0,
  submittedPeers: 0,
  expectedPeers: 0,
};

const addAssignments = (counts: ReviewCounts, row: AssignmentRow): ReviewCounts => {
  const total = Number(row.total);
  const submitted = row.status === 'SUBMITTED' ? total : 0;
  return row.type === 'SELF'
    ? {
        ...counts,
        expectedSelf: counts.expectedSelf + total,
        submittedSelf: counts.submittedSelf + submitted,
      }
    : {
        ...counts,
        expectedPeers: counts.expectedPeers + total,
        submittedPeers: counts.submittedPeers + submitted,
      };
};

/**
 * Two queries, one after the other, for any number of reviews. Before, each review ran
 * seven queries at once and a short list hit CONNECTION_QUEUE_LIMIT_REACHED in Forge SQL.
 * See docs/ARCHITECTURE.md, "Consultas por invocación".
 */
export const sqlReviewCountsRepository: ReviewCountsRepository = {
  async countByReview(reviewIds) {
    const counts = new Map<string, ReviewCounts>(reviewIds.map((id) => [id, ZERO]));
    if (reviewIds.length === 0) return counts;

    const people = await sql
      .prepare<PeopleRow>(COUNT_PEOPLE(reviewIds.length))
      .bindParams(...reviewIds)
      .execute();
    const assignments = await sql
      .prepare<AssignmentRow>(COUNT_ASSIGNMENTS(reviewIds.length))
      .bindParams(...reviewIds)
      .execute();

    for (const row of people.rows) {
      const current = counts.get(row.review_id);
      if (current) counts.set(row.review_id, { ...current, peopleCount: Number(row.total) });
    }
    for (const row of assignments.rows) {
      const current = counts.get(row.review_id);
      if (current) counts.set(row.review_id, addAssignments(current, row));
    }
    return counts;
  },
};
