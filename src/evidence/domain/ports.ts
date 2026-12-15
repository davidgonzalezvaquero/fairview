import type { Evidence, EvidenceCandidate, EvidencePeriod, SourcedEvidenceType } from './entities';

export interface EvidenceSearchQuery extends EvidencePeriod {
  /**
   * accountId of the person whose work is searched (the reviewee). Backend only:
   * never returned, logged or sent to the LLM (D-03).
   */
  readonly subjectAccountId: string;
  readonly limit: number;
}

export type EvidenceLookup =
  /** The URL does not belong to this source. */
  | { readonly kind: 'NOT_RECOGNISED' }
  /** The URL belongs to this source but the item cannot be read or dated: reject it. */
  | { readonly kind: 'UNVERIFIABLE' }
  | { readonly kind: 'FOUND'; readonly candidate: EvidenceCandidate };

/**
 * One implementation per source, with the permissions of the current user. A source
 * throws when it fails; callers isolate that failure from the other sources. Errors
 * must not carry queries, URLs or accountIds.
 */
export interface EvidenceSource {
  readonly type: SourcedEvidenceType;
  /** The subject's items with activity in the period. The domain filters them again. */
  searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]>;
  /**
   * Reads one item by URL. `query` lets a source with no direct lookup search the
   * subject's items and match the URL. Never fetches the URL itself.
   */
  findByUrl(url: string, query: EvidenceSearchQuery): Promise<EvidenceLookup>;
}

/** Implemented by `evidence/domain/services/filterEvidenceByPeriod.ts`; injected into use cases. */
export type FilterEvidenceByPeriod = (
  candidates: readonly EvidenceCandidate[],
  period: EvidencePeriod,
) => readonly EvidenceCandidate[];

export interface EvidenceRepository {
  listByAnswerIds(answerIds: readonly string[]): Promise<readonly Evidence[]>;
  /** Replaces every evidence of the answer. An empty list removes them. */
  replaceForAnswer(answerId: string, evidence: readonly Evidence[]): Promise<void>;
}
