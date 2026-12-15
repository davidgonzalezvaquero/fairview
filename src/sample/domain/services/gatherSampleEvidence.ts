import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import { logError } from '../../../shared/logError';
import type { IsoDateTime } from '../../../shared/types';
import type { SampleEvidenceReader } from '../ports';
import { SAMPLE_EVIDENCE_PHASE_BUDGET_MS } from '../sampleConstants';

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
 * The real work items of every reviewee over the whole span of the set, as the person who loads
 * the data: ONE call to the reader for everyone (it batches the Jira reads across people),
 * `splitEvidenceByPeriod` shares the result out per period. The whole phase has
 * `SAMPLE_EVIDENCE_PHASE_BUDGET_MS`; people who are not read in time, or whose read fails, count
 * as having no evidence (ratings 2 to 4) and the failure is logged without ids. Nothing leaves
 * memory except what `buildSampleAnswers` stores.
 */
export const gatherSampleEvidence = async (
  accountIds: readonly string[],
  span: { readonly from: IsoDateTime; readonly to: IsoDateTime },
  dependencies: GatherSampleEvidenceDependencies,
): Promise<ReadonlyMap<string, readonly EvidenceCandidate[]>> => {
  const found = new Map<string, readonly EvidenceCandidate[]>(accountIds.map((id) => [id, []]));
  if (accountIds.length === 0) return found;
  const guard = timeoutAfter(SAMPLE_EVIDENCE_PHASE_BUDGET_MS + GRACE_MS);
  try {
    const read = await Promise.race([
      dependencies.reader.readActivity({
        subjectAccountIds: accountIds,
        ...span,
        deadlineMs: SAMPLE_EVIDENCE_PHASE_BUDGET_MS,
      }),
      guard.promise,
    ]);
    for (const accountId of accountIds) found.set(accountId, read?.get(accountId) ?? []);
  } catch (error) {
    logError('sample evidence read failed', error);
  } finally {
    guard.cancel();
  }
  return found;
};
