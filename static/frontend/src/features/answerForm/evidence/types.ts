import type { EvidenceCandidateView } from '@shared/types';

export interface SelectedEvidence extends EvidenceCandidateView {
  readonly suggestedByRovo: boolean;
  /** URLs this item had before the backend saved it under another one. */
  readonly previousUrls?: readonly string[];
}
