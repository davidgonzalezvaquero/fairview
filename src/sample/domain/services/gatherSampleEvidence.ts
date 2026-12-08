import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import { logError } from '../../../shared/logError';
import type { IsoDateTime } from '../../../shared/types';
import type { SampleEvidenceReader } from '../ports';
import {
  SAMPLE_EVIDENCE_CONCURRENCY,
  SAMPLE_EVIDENCE_PERSON_DEADLINE_MS,
  SAMPLE_EVIDENCE_PHASE_BUDGET_MS,
} from '../sampleConstants';
import { mapWithConcurrency } from './mapWithConcurrency';

export interface GatherSampleEvidenceDependencies {
  /** Jira only (D-07): no titles of restricted pages are stored. */
  readonly reader: SampleEvidenceReader;
}

/** Extra time over the reader's own deadline before the call is given up on. */
const GRACE_MS = 500;

const timeoutAfter = (ms: number): { promise: Promise<null>; cancel: () => void } => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const promise = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), Math.max(ms, 0));
  });
  return { promise, cancel: () => clearTimeout(timer) };
};

/**
 * The real work items of each reviewee over the whole span of the set: ONE read per person
 * (the Teamwork Graph queries have no date filter), as the person who loads the data;
 * `splitEvidenceByPeriod` shares them out per period. Each person has `SAMPLE_EVIDENCE_PERSON_DEADLINE_MS`
 * and the whole phase `SAMPLE_EVIDENCE_PHASE_BUDGET_MS`; a person who is not read in time, or
 * whose read fails, counts as having no evidence (ratings 2 to 4) and the failure is logged
 * without ids. Nothing leaves memory except what `buildSampleAnswers` stores.
 */
export const gatherSampleEvidence = async (
  accountIds: readonly string[],
  span: { readonly from: IsoDateTime; readonly to: IsoDateTime },
  dependencies: GatherSampleEvidenceDependencies,
  now: () => number = Date.now,
): Promise<ReadonlyMap<string, readonly EvidenceCandidate[]>> => {
  const phaseEndsAt = now() + SAMPLE_EVIDENCE_PHASE_BUDGET_MS;
  const found = await mapWithConcurrency(
    accountIds,
    SAMPLE_EVIDENCE_CONCURRENCY,
    async (accountId) => {
      const deadlineMs = Math.min(SAMPLE_EVIDENCE_PERSON_DEADLINE_MS, phaseEndsAt - now());
      if (deadlineMs <= 0) return [accountId, []] as const;
      const guard = timeoutAfter(deadlineMs + GRACE_MS);
      try {
        const candidates = await Promise.race([
          dependencies.reader.readActivity({ subjectAccountId: accountId, ...span, deadlineMs }),
          guard.promise,
        ]);
        return [accountId, candidates ?? []] as const;
      } catch (error) {
        logError('sample evidence read failed', error);
        return [accountId, []] as const;
      } finally {
        guard.cancel();
      }
    },
  );
  return new Map(found);
};
