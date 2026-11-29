import type { EvidenceCandidateView, EvidenceSuggestionView } from '@shared/types';
import { useState } from 'react';
import type { SelectedEvidence } from './types';

export interface EvidenceRows {
  readonly rows: readonly SelectedEvidence[];
  readonly toggle: (row: SelectedEvidence) => void;
  readonly addLink: (candidate: EvidenceCandidateView) => void;
}

/** Suggestions first, then saved or pasted items. Unticked items stay visible. */
export const useEvidenceRows = (
  suggestions: readonly EvidenceSuggestionView[],
  selected: readonly SelectedEvidence[],
  onChange: (next: readonly SelectedEvidence[]) => void,
): EvidenceRows => {
  const [extras, setExtras] = useState<readonly SelectedEvidence[]>(selected);
  const byUrl = new Map<string, SelectedEvidence>();
  [
    ...suggestions.map((item) => ({ ...item, suggestedByRovo: true })),
    ...extras,
    ...selected,
  ].forEach((item) => {
    if (!byUrl.has(item.url)) byUrl.set(item.url, item);
  });
  const isSelected = (url: string): boolean => selected.some((item) => item.url === url);
  const remember = (added: SelectedEvidence): void =>
    setExtras((current) => [...current.filter((item) => item.url !== added.url), added]);

  const toggle = (row: SelectedEvidence): void => {
    const current = selected.find((item) => item.url === row.url);
    // Keeps the flag of an unticked saved or pasted item for when it is ticked again.
    remember(current ?? row);
    onChange(current ? selected.filter((item) => item.url !== row.url) : [...selected, row]);
  };

  const addLink = (candidate: EvidenceCandidateView): void => {
    if (isSelected(candidate.url)) return;
    const added = { ...candidate, suggestedByRovo: false };
    remember(added);
    onChange([...selected, added]);
  };

  return { rows: [...byUrl.values()], toggle, addLink };
};
