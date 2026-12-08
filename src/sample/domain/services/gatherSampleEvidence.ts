import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import { searchEvidenceSources } from '../../../rovo/domain/services/searchEvidenceSources';
import { logError } from '../../../shared/logError';
import type { IsoDateTime } from '../../../shared/types';
import {
  SAMPLE_EVIDENCE_CONCURRENCY,
  SAMPLE_EVIDENCE_SPAN_LIMIT,
  SAMPLE_EVIDENCE_TIMEOUT_MS,
} from '../sampleConstants';
import { mapWithConcurrency } from './mapWithConcurrency';

export interface GatherSampleEvidenceDependencies {
  /** Jira only (D-07): no titles of restricted pages are stored. */
  readonly sources: readonly EvidenceSource[];
  readonly filterByPeriod: FilterEvidenceByPeriod;
}

/**
 * The real work items of each reviewee over the whole span of the set (one call per person;
 * `splitEvidenceByPeriod` shares them out), as the person who loads the data.
 * A person whose search fails is treated as having no evidence (ratings 2 to 4), and the
 * failure is logged without ids. Nothing leaves memory except what `buildSampleAnswers` stores.
 */
export const gatherSampleEvidence = async (
  accountIds: readonly string[],
  period: { readonly periodFrom: IsoDateTime; readonly periodTo: IsoDateTime },
  dependencies: GatherSampleEvidenceDependencies,
): Promise<ReadonlyMap<string, readonly EvidenceCandidate[]>> => {
  const found = await mapWithConcurrency(
    accountIds,
    SAMPLE_EVIDENCE_CONCURRENCY,
    async (accountId) => {
      try {
        const candidates = await searchEvidenceSources(
          { ...period, subjectAccountId: accountId, limit: SAMPLE_EVIDENCE_SPAN_LIMIT },
          {
            sources: dependencies.sources,
            filterByPeriod: dependencies.filterByPeriod,
            onFailure: (_source, error) => logError('sample evidence source failed', error),
            timeoutMs: SAMPLE_EVIDENCE_TIMEOUT_MS,
          },
        );
        return [accountId, candidates ?? []] as const;
      } catch (error) {
        logError('sample evidence search failed', error);
        return [accountId, []] as const;
      }
    },
  );
  return new Map(found);
};
