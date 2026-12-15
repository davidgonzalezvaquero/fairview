import type { EvidenceCandidateView, EvidenceSuggestionView } from '@shared/types';
import { useState } from 'react';
import { buildRows, buildSearchRows, findSourcedTwin, sharesUrl } from './matchEvidence';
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
  /** True while the items are search results: attached items that do not match are not listed. */
  isSearch = false,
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

  const rows = isSearch
    ? buildSearchRows(suggestions, selected)
    : buildRows(suggestions, extras, selected);

  const addLink = (candidate: EvidenceCandidateView): void => {
    const pasted = { ...candidate, suggestedByRovo: false };
    if (isChecked(pasted)) return;
    // A Loom video already listed is ticked as that item, so there is one row, typed LOOM.
    const added = findSourcedTwin(pasted, rows) ?? pasted;
    remember(added);
    onChange([...selected, added]);
  };

  return { rows, isChecked, toggle, addLink };
};
