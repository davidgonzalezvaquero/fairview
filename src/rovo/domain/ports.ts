import type { Evidence, IsoDateTime, PersonSummary } from '../../shared/types';

export interface SuggestEvidenceInput {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
}

export interface SummarizePersonInput {
  readonly reviewId: string;
  readonly accountId: string;
}

/**
 * Rovo suggests evidence and writes summaries. It never returns ratings,
 * rankings or an ordering of people, and never reveals peer identities.
 */
export interface RovoGateway {
  suggestEvidence(input: SuggestEvidenceInput): Promise<readonly Evidence[]>;
  summarizePerson(input: SummarizePersonInput): Promise<PersonSummary>;
}
