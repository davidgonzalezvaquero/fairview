import type { EvidenceCandidate, EvidencePeriod } from '../../../evidence/domain/entities';
import type { FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import { SAMPLE_EVIDENCE_LIMIT } from '../sampleConstants';

/**
 * Shares the evidence read once per person over the whole span among the periods, in memory.
 * A candidate goes to every period where it has activity; each person keeps at most
 * `SAMPLE_EVIDENCE_LIMIT` per period, in the order received (most recent activity first).
 * A period where a person has nothing leaves the other periods untouched. Result index = period.
 */
export const splitEvidenceByPeriod = (
  evidenceByReviewee: ReadonlyMap<string, readonly EvidenceCandidate[]>,
  periods: readonly EvidencePeriod[],
  filterByPeriod: FilterEvidenceByPeriod,
): readonly ReadonlyMap<string, readonly EvidenceCandidate[]>[] =>
  periods.map(
    (period) =>
      new Map(
        [...evidenceByReviewee].map(([accountId, candidates]) => [
          accountId,
          filterByPeriod(candidates, period).slice(0, SAMPLE_EVIDENCE_LIMIT),
        ]),
      ),
  );
