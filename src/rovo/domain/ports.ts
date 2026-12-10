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
