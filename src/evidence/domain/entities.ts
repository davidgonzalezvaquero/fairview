import type { EvidenceCandidateView, IsoDateTime, SourcedEvidenceType } from '../../shared/types';

export type {
  Evidence,
  EvidenceCandidateView,
  EvidenceSuggestionView,
  EvidenceType,
  EvidenceView,
  Rating,
  SourcedEvidenceType,
} from '../../shared/types';

/** Review period, both days included. */
export interface EvidencePeriod {
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
}

/** Backend-only item found in a source, with the dates used by the period filter. */
export interface EvidenceCandidate extends EvidenceCandidateView {
  readonly type: SourcedEvidenceType;
  /** Created, updated and resolved dates known for the item. Never sent to the client. */
  readonly activityDates: readonly IsoDateTime[];
  /** Longer text of the item, used only to search. Never sent to the client or logged. */
  readonly description?: string;
}
