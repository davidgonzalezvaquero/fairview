import type { EvidenceCandidateView, EvidenceSuggestionView } from '@shared/types';
import { useState } from 'react';
import { buildRows, sharesUrl } from './matchEvidence';
import type { SelectedEvidence } from './types';

export interface EvidenceRows {
  readonly rows: readonly SelectedEvidence[];
  readonly isChecked: (row: SelectedEvidence) => boolean;
  readonly toggle: (row: SelectedEvidence) => void;
  readonly addLink: (candidate: EvidenceCandidateView) => void;
}

/** Unticked items stay visible. */
export const useEvidenceRows = (
  suggestions: readonly EvidenceSuggestionView[],
  selected: readonly SelectedEvidence[],
  onChange: (next: readonly SelectedEvidence[]) => void,
): EvidenceRows => {
  const [extras, setExtras] = useState<readonly SelectedEvidence[]>(selected);
  const isChecked = (row: SelectedEvidence): boolean =>
    selected.some((item) => sharesUrl(item, row));
  const remember = (added: SelectedEvidence): void =>
    setExtras((current) => [...current.filter((item) => !sharesUrl(item, added)), added]);

  const toggle = (row: SelectedEvidence): void => {
    const current = selected.find((item) => sharesUrl(item, row));
    // Keeps the flag of an unticked saved or pasted item for when it is ticked again.
    remember(current ?? row);
    onChange(current ? selected.filter((item) => !sharesUrl(item, row)) : [...selected, row]);
  };

  const addLink = (candidate: EvidenceCandidateView): void => {
    const added = { ...candidate, suggestedByRovo: false };
    if (isChecked(added)) return;
    remember(added);
    onChange([...selected, added]);
  };

  return { rows: buildRows(suggestions, extras, selected), isChecked, toggle, addLink };
};
