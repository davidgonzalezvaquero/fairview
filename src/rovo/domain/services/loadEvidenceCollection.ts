import type { EvidenceCandidate, SourcedEvidenceType } from '../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import type { EvidenceCollectionCache, EvidenceCollectionKey } from '../ports';
import { searchEvidenceSources } from './searchEvidenceSources';

/** Items read from each source for the collection. */
export const COLLECTION_LIMIT_PER_SOURCE = 50;

export interface LoadEvidenceCollectionDependencies {
  readonly sources: readonly EvidenceSource[];
  readonly filterByPeriod: FilterEvidenceByPeriod;
  readonly onFailure: (stage: SourcedEvidenceType | 'CACHE', error: unknown) => void;
  readonly timeoutMs: number;
  readonly cache?: EvidenceCollectionCache;
  readonly now?: () => Date;
}

/**
 * Everything the sources know about the reviewee's work in the period, read once per
 * reviewer, reviewee and period. A fresh cached copy is served as is; a new read is cached
 * with the short `partial` window when a source failed, so a partial list is never kept as long
 * as a complete one. `null` when every source failed, and then nothing is cached. A broken cache never fails the request.
 */
export const loadEvidenceCollection = async (
  key: EvidenceCollectionKey,
  dependencies: LoadEvidenceCollectionDependencies,
): Promise<readonly EvidenceCandidate[] | null> => {
  const { cache, onFailure } = dependencies;
  const now = (dependencies.now ?? (() => new Date()))();

  if (cache) {
    try {
      const cached = await cache.get(key, now);
      if (cached) return cached;
    } catch (error) {
      onFailure('CACHE', error);
    }
  }

  let someSourceFailed = false;
  const collection = await searchEvidenceSources(
    {
      subjectAccountId: key.revieweeId,
      periodFrom: key.periodFrom,
      periodTo: key.periodTo,
      limit: COLLECTION_LIMIT_PER_SOURCE,
    },
    {
      sources: dependencies.sources,
      filterByPeriod: dependencies.filterByPeriod,
      onFailure: (source, error) => {
        someSourceFailed = true;
        onFailure(source, error);
      },
      timeoutMs: dependencies.timeoutMs,
    },
  );
  if (!collection) return null;

  if (cache) {
    try {
      await cache.put(key, collection, now, { partial: someSourceFailed });
    } catch (error) {
      onFailure('CACHE', error);
    }
  }
  return collection;
};
