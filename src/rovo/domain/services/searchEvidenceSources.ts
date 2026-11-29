import type { EvidenceCandidate, SourcedEvidenceType } from '../../../evidence/domain/entities';
import type {
  EvidenceSearchQuery,
  EvidenceSource,
  FilterEvidenceByPeriod,
} from '../../../evidence/domain/ports';
import { withTimeout } from './withTimeout';

const latestActivity = (candidate: EvidenceCandidate): number =>
  Math.max(0, ...candidate.activityDates.map((date) => Date.parse(date) || 0));

/** Takes one item per source in turns, skipping URLs already taken. */
const interleave = (
  groups: readonly (readonly EvidenceCandidate[])[],
): readonly EvidenceCandidate[] => {
  const byUrl = new Map<string, EvidenceCandidate>();
  const longest = Math.max(0, ...groups.map((group) => group.length));
  for (let turn = 0; turn < longest; turn += 1) {
    for (const group of groups) {
      const candidate = group[turn];
      if (candidate && !byUrl.has(candidate.url)) byUrl.set(candidate.url, candidate);
    }
  }
  return [...byUrl.values()];
};

/**
 * Searches every source in parallel, isolating failures and slow sources. Items are filtered
 * by period and returned in fallback order. `null` means every source failed.
 */
export const searchEvidenceSources = async (
  query: EvidenceSearchQuery,
  dependencies: {
    readonly sources: readonly EvidenceSource[];
    readonly filterByPeriod: FilterEvidenceByPeriod;
    readonly onFailure: (source: SourcedEvidenceType, error: unknown) => void;
    readonly timeoutMs: number;
  },
): Promise<readonly EvidenceCandidate[] | null> => {
  const { sources, filterByPeriod, onFailure, timeoutMs } = dependencies;
  const results = await Promise.all(
    sources.map(async (source) => {
      try {
        const items = await withTimeout(() => source.searchItems(query), timeoutMs);
        const inPeriod = [...filterByPeriod(items, query)];
        inPeriod.sort((left, right) => latestActivity(right) - latestActivity(left));
        return inPeriod.slice(0, query.limit);
      } catch (error) {
        onFailure(source.type, error);
        return null;
      }
    }),
  );

  const groups = results.flatMap((group) => (group ? [group] : []));
  return groups.length === 0 ? null : interleave(groups);
};
