import type { EvidenceCandidate, EvidencePeriod } from '../../../evidence/domain/entities';
import type { FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import { SAMPLE_EVIDENCE_LIMIT } from '../sampleConstants';

const toDay = (value: string): string => value.slice(0, 10);

/** Latest activity of the candidate INSIDE the period, as `YYYY-MM-DD`. */
const latestIn = (candidate: EvidenceCandidate, period: EvidencePeriod): string =>
  candidate.activityDates
    .map(toDay)
    .filter((day) => day >= toDay(period.periodFrom) && day <= toDay(period.periodTo))
    .reduce((max, day) => (day > max ? day : max), '');

/**
 * Shares the evidence read once per person over the whole span among the periods, in memory.
 * A candidate goes to every period where it has activity. Each person keeps at most
 * `SAMPLE_EVIDENCE_LIMIT` PER PERIOD, the most recent activity of that period first, so a busy
 * recent period never empties an old one and an empty period never affects the others.
 * Result index = period.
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
          [...filterByPeriod(candidates, period)]
            .sort((left, right) => latestIn(right, period).localeCompare(latestIn(left, period)))
            .slice(0, SAMPLE_EVIDENCE_LIMIT),
        ]),
      ),
  );
