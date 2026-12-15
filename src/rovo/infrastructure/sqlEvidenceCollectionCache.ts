import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type { EvidenceCollectionCache, EvidenceCollectionKey } from '../domain/ports';

/** A complete entry is served for this long after it was stored. */
const FRESH_MS = 15 * 60_000;
/** An entry read while a source was failing: short, so that source is retried soon. */
const PARTIAL_FRESH_MS = 2 * 60_000;

const SELECT_COLLECTION = `SELECT payload, fetched_at, fresh_for_ms FROM evidence_collection
  WHERE reviewer_id = ? AND reviewee_id = ? AND period_from = ? AND period_to = ? LIMIT 1`;

const UPSERT_COLLECTION = `INSERT INTO evidence_collection
  (reviewer_id, reviewee_id, period_from, period_to, payload, fetched_at, fresh_for_ms)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE payload = VALUES(payload), fetched_at = VALUES(fetched_at),
    fresh_for_ms = VALUES(fresh_for_ms)`;

/** Rows nobody can read any more are removed, so the copy never outlives its 15 minutes. */
const PURGE_EXPIRED = `DELETE FROM evidence_collection WHERE fetched_at < ?`;

interface CollectionRow {
  readonly payload: string;
  readonly fetched_at: string;
  readonly fresh_for_ms?: number | string | null;
}

const freshWindow = (stored: CollectionRow['fresh_for_ms']): number => {
  const value = Number(stored);
  return Number.isFinite(value) && value > 0 ? Math.min(value, FRESH_MS) : FRESH_MS;
};

const isCandidate = (value: unknown): value is EvidenceCandidate => {
  if (typeof value !== 'object' || value === null) return false;
  const { type, title, url, activityDates } = value as Record<string, unknown>;
  return (
    typeof type === 'string' &&
    typeof title === 'string' &&
    typeof url === 'string' &&
    Array.isArray(activityDates)
  );
};

/** A payload that is not a list of candidates is a miss, never an error. */
const parsePayload = (raw: string): readonly EvidenceCandidate[] | undefined => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every(isCandidate) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Forge SQL copy of a collection. The key holds the reviewer because the graph runs with
 * the reviewer's permissions. Backend only: nothing here is returned or logged.
 */
export const sqlEvidenceCollectionCache: EvidenceCollectionCache = {
  async get(key: EvidenceCollectionKey, now: Date) {
    const result = await sql
      .prepare<CollectionRow>(SELECT_COLLECTION)
      .bindParams(key.reviewerId, key.revieweeId, key.periodFrom, key.periodTo)
      .execute();
    const row = result.rows[0];
    if (!row) return undefined;
    const age = now.getTime() - Date.parse(row.fetched_at);
    if (Number.isNaN(age) || age < 0 || age >= freshWindow(row.fresh_for_ms)) return undefined;
    return parsePayload(row.payload);
  },

  async put(
    key: EvidenceCollectionKey,
    items: readonly EvidenceCandidate[],
    now: Date,
    options?: { readonly partial?: boolean },
  ) {
    await sql
      .prepare<UpdateQueryResponse>(UPSERT_COLLECTION)
      .bindParams(
        key.reviewerId,
        key.revieweeId,
        key.periodFrom,
        key.periodTo,
        JSON.stringify(items),
        now.toISOString(),
        options?.partial ? PARTIAL_FRESH_MS : FRESH_MS,
      )
      .execute();
    await sql
      .prepare<UpdateQueryResponse>(PURGE_EXPIRED)
      .bindParams(new Date(now.getTime() - FRESH_MS).toISOString())
      .execute();
  },
};
