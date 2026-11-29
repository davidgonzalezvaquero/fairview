import type { SourcedEvidenceType } from '../../shared/types';

export type { Evidence, PersonSummary } from '../../shared/types';

/** The only data about an item that reaches the LLM: no names, accountIds, URLs or ratings. */
export interface EvidenceSelectionCandidate {
  /** Opaque per-request reference such as `e1`. */
  readonly ref: string;
  readonly type: SourcedEvidenceType;
  /** Participant names already redacted. */
  readonly title: string;
}

export interface EvidenceSelectionInput {
  readonly question: {
    readonly title: string;
    readonly helpText?: string;
    readonly competency: string;
  };
  readonly candidates: readonly EvidenceSelectionCandidate[];
  readonly maxItems: number;
}

/** Inputs of the Rovo action `suggest-evidence`. They never authorise by themselves. */
export interface SuggestEvidenceActionInput {
  readonly reviewId: string;
  readonly questionId: string;
  /** Absent = the current user's own self-review in that review. */
  readonly assignmentId?: string;
}
