import type { IsoDateTime } from '../../shared/types';
import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceSelectionInput,
  PersonSummaryInput,
  QuestionDraftInput,
  ThemeDetectionInput,
} from './entities';

export interface RovoEvidenceGateway {
  /**
   * Asks the LLM to choose and order evidence for one question. Returns the raw,
   * untrusted output (expected `{"refs":["e2","e1"]}`) for the domain to validate.
   * Throws when the LLM is unavailable. Prompt and output are never logged.
   */
  suggestEvidence(input: EvidenceSelectionInput): Promise<unknown>;
}

/**
 * Forge LLM calls of FV-6b. Both return the raw, untrusted output for the domain
 * guardrails and throw when the LLM is unavailable. Prompt and output are never logged.
 */
export interface RovoInsightsGateway {
  /** Expected `{"strengths":"","whereToGrow":""}`. */
  summarizePerson(input: PersonSummaryInput): Promise<unknown>;
  /** Expected `{"context":""}`. Gets only the project signals, never the comments. */
  describeContext(contextNotes: readonly string[]): Promise<unknown>;
  /** Expected `{"themes":[{"title":"","tone":"CONCERN","refs":["c1"]}]}`. */
  detectThemes(input: ThemeDetectionInput): Promise<unknown>;
}

/**
 * Rovo suggests evidence and writes summaries. It never returns ratings,
 * rankings or an ordering of people, and never reveals peer identities.
 */
export interface RovoGateway extends RovoEvidenceGateway, RovoInsightsGateway {}

/**
 * Forge LLM call of D-21. Returns the raw, untrusted output (expected
 * `{"questions":[{"title":"","helpText":"","competency":""}]}`) for the domain guardrail and
 * throws when the LLM is unavailable. Prompt and output are never logged.
 */
export interface RovoAuthoringGateway {
  suggestQuestions(input: QuestionDraftInput): Promise<unknown>;
}

/** Who reads whose work, in which period. The graph runs with the reviewer's permissions. */
export interface EvidenceCollectionKey {
  readonly reviewerId: string;
  readonly revieweeId: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
}

/**
 * Short-lived copy of everything the sources returned for one key. A complete entry is fresh
 * for 15 minutes; a `partial` one (a source failed) for 2, so a source that keeps failing is
 * not asked again on every keystroke but comes back soon. Backend-only: never returned or logged.
 */
export interface EvidenceCollectionCache {
  get(key: EvidenceCollectionKey, now: Date): Promise<readonly EvidenceCandidate[] | undefined>;
  put(
    key: EvidenceCollectionKey,
    items: readonly EvidenceCandidate[],
    now: Date,
    options?: { readonly partial?: boolean },
  ): Promise<void>;
}
