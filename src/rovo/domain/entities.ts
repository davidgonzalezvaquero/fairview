import type { SourcedEvidenceType, SuggestEvidenceResponse } from '../../shared/types';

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

/**
 * Inputs of the Rovo action `suggest-evidence`. All optional: they only narrow down the
 * current user's own pending assessments and never authorise by themselves.
 */
export interface SuggestEvidenceActionInput {
  readonly reviewId?: string;
  readonly questionId?: string;
  readonly assignmentId?: string;
}

/**
 * One assessment question of the current user, offered when the inputs match several.
 * The reviewee's name is allowed here; no accountId and nothing about other reviewers.
 */
export interface SuggestEvidenceChoice {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
  readonly reviewName: string;
  readonly revieweeName: string;
  readonly competency: string;
}

export type SuggestEvidenceActionResponse =
  | SuggestEvidenceResponse
  | { readonly choices: readonly SuggestEvidenceChoice[] };
