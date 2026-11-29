import {
  loadOpenAssignment,
  type LoadOpenAssignmentDependencies,
} from '../../../answer/domain/services/loadOpenAssignment';
import type {
  Result,
  VerifyEvidenceLinkRequest,
  VerifyEvidenceLinkResponse,
} from '../../../shared/types';
import { ok } from '../../../shared/result';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../ports';
import { resolveEvidence } from './resolveEvidence';

/** `+ Add evidence by link`: checks a pasted URL against the reviewee's work in the period. */
export const verifyEvidenceLink = async (
  input: VerifyEvidenceLinkRequest & { readonly actorAccountId: string },
  dependencies: LoadOpenAssignmentDependencies & {
    readonly sources: readonly EvidenceSource[];
    readonly filterByPeriod: FilterEvidenceByPeriod;
  },
): Promise<Result<VerifyEvidenceLinkResponse>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;

  const resolved = await resolveEvidence(
    {
      url: input.url,
      suggestedByRovo: false,
      periodFrom: review.periodFrom,
      periodTo: review.periodTo,
      subjectAccountId: assignment.revieweeId,
    },
    dependencies,
  );
  if (!resolved.ok) return resolved;

  const { type, externalId, title, url } = resolved.value;
  return ok({ type, externalId, title, url });
};
