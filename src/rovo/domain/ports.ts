import type { PersonSummary } from '../../shared/types';
import type { EvidenceSelectionInput } from './entities';

export interface SummarizePersonInput {
  readonly reviewId: string;
  readonly accountId: string;
}

export interface RovoEvidenceGateway {
  /**
   * Asks the LLM to choose and order evidence for one question. Returns the raw,
   * untrusted output (expected `{"refs":["e2","e1"]}`) for the domain to validate.
   * Throws when the LLM is unavailable. Prompt and output are never logged.
   */
  suggestEvidence(input: EvidenceSelectionInput): Promise<unknown>;
}

/**
 * Rovo suggests evidence and writes summaries. It never returns ratings,
 * rankings or an ordering of people, and never reveals peer identities.
 */
export interface RovoGateway extends RovoEvidenceGateway {
  /** Block 3 (FV-5 / FV-6). */
  summarizePerson(input: SummarizePersonInput): Promise<PersonSummary>;
}
