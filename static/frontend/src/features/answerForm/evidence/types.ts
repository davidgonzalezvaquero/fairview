import type { EvidenceCandidateView } from '@shared/types';

export interface SelectedEvidence extends EvidenceCandidateView {
  readonly suggestedByRovo: boolean;
}
