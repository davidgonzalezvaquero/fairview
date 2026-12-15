import { sql } from '@forge/sql';
import type { SubmissionPresenceReader } from '../domain/ports';
import { inClause } from '../../shared/infrastructure/sql/inClause';

interface PresenceRow {
  readonly review_id: string;
}

/** One query for every review; ids are bound, never concatenated. */
const selectPresence = (count: number): string =>
  `SELECT review_id FROM assignments
  WHERE review_id IN ${inClause(count)}
  AND status = 'SUBMITTED' AND removed_at IS NULL
  GROUP BY review_id`;

export const sqlSubmissionPresenceReader: SubmissionPresenceReader = {
  async listReviewIdsWithSubmissions(reviewIds): Promise<ReadonlySet<string>> {
    const unique = [...new Set(reviewIds)];
    if (unique.length === 0) return new Set();
    const result = await sql
      .prepare<PresenceRow>(selectPresence(unique.length))
      .bindParams(...unique)
      .execute();
    return new Set(result.rows.map((row) => row.review_id));
  },
};
