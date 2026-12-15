import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { Evidence, EvidenceType } from '../domain/entities';
import type { EvidenceRepository } from '../domain/ports';
import { inClause } from '../../shared/infrastructure/sql/inClause';

interface EvidenceRow {
  readonly id: string;
  readonly answer_id: string;
  readonly type: EvidenceType;
  readonly external_id: string | null;
  readonly title: string;
  readonly url: string;
  /** BOOLEAN may come back as 0/1. */
  readonly suggested_by_rovo: boolean | number;
}

const selectByAnswerIds = (count: number): string =>
  `SELECT id, answer_id, type, external_id, title, url, suggested_by_rovo
  FROM evidence WHERE answer_id IN ${inClause(count)}
  ORDER BY answer_id, id`;
const DELETE_BY_ANSWER_ID = `DELETE FROM evidence WHERE answer_id = ?`;
const INSERT_EVIDENCE = `INSERT INTO evidence
  (id, answer_id, type, external_id, title, url, suggested_by_rovo) VALUES (?, ?, ?, ?, ?, ?, ?)`;

const toEvidence = (row: EvidenceRow): Evidence => ({
  id: row.id,
  answerId: row.answer_id,
  type: row.type,
  externalId: row.external_id ?? undefined,
  title: row.title,
  url: row.url,
  suggestedByRovo: Boolean(row.suggested_by_rovo),
});

export const sqlEvidenceRepository: EvidenceRepository = {
  async listByAnswerIds(answerIds: readonly string[]): Promise<readonly Evidence[]> {
    // `IN ()` is not valid SQL.
    if (answerIds.length === 0) return [];
    const result = await sql
      .prepare<EvidenceRow>(selectByAnswerIds(answerIds.length))
      .bindParams(...answerIds)
      .execute();
    return result.rows.map(toEvidence);
  },

  /** Not atomic: one statement per query, so a failed insert leaves a partial list. */
  async replaceForAnswer(answerId: string, evidence: readonly Evidence[]): Promise<void> {
    await sql.prepare<UpdateQueryResponse>(DELETE_BY_ANSWER_ID).bindParams(answerId).execute();
    for (const item of evidence) {
      await sql
        .prepare<UpdateQueryResponse>(INSERT_EVIDENCE)
        .bindParams(
          item.id,
          answerId,
          item.type,
          item.externalId ?? null,
          item.title,
          item.url,
          item.suggestedByRovo,
        )
        .execute();
    }
  },
};
