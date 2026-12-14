import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import { SAMPLE_EVIDENCE_LIMIT } from '../sampleConstants';

const latestDay = (candidate: EvidenceCandidate): string =>
  candidate.activityDates.reduce((max, date) => (date > max ? date : max), '');

/**
 * SAMPLE DATA ONLY: a deliberate exception to AGENTS.md rule 8 (evidence only of the period),
 * approved on 2026-12-14. Older sample periods usually have no Jira issue, so a person with none
 * in a period gets their other issues (any period, most recent first), and the same link may
 * repeat across sample reviews. Real reviews never do this.
 */
export const fillPeriodsWithoutEvidence = (
  byPeriod: readonly ReadonlyMap<string, readonly EvidenceCandidate[]>[],
  bySpan: ReadonlyMap<string, readonly EvidenceCandidate[]>,
): readonly ReadonlyMap<string, readonly EvidenceCandidate[]>[] => {
  const fallback = new Map(
    [...bySpan].map(([accountId, candidates]) => [
      accountId,
      [...candidates]
        .sort((left, right) => latestDay(right).localeCompare(latestDay(left)))
        .slice(0, SAMPLE_EVIDENCE_LIMIT),
    ]),
  );
  return byPeriod.map(
    (period) =>
      new Map(
        [...fallback].map(([accountId, other]) => {
          const own = period.get(accountId) ?? [];
          return [accountId, own.length > 0 ? own : other];
        }),
      ),
  );
};
