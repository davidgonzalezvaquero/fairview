import type { EvidenceCounts, EvidenceSuggestionView, SourcedEvidenceType } from '@shared/types';
import { useState } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';
import type { SearchTarget } from './evidenceSearchController';
import type { EvidenceSuggestionsState } from './useEvidenceSuggestions';
import { useEvidenceSearch } from './useEvidenceSearch';

export interface EvidencePanelSearch {
  readonly text: string;
  readonly type: SourcedEvidenceType | undefined;
  readonly setText: (text: string) => void;
  readonly setType: (type: SourcedEvidenceType | undefined) => void;
  readonly showMore: () => void;
  /** False while there is no text, no type and no `Show more`: the Rovo suggestions show. */
  readonly isSearching: boolean;
  readonly status: 'idle' | 'loading' | 'ready' | 'error';
  readonly items: readonly EvidenceSuggestionView[];
  readonly total: number;
  readonly counts: EvidenceCounts;
  readonly canShowMore: boolean;
}

/** Text, type and page of the panel, and what to list: suggestions or search results. */
export const useEvidencePanelSearch = (
  api: EvidenceApi,
  target: SearchTarget,
  suggestions: EvidenceSuggestionsState,
): EvidencePanelSearch => {
  const [text, setTextState] = useState('');
  const [type, setTypeState] = useState<SourcedEvidenceType | undefined>();
  const [page, setPage] = useState(0);
  const [browse, setBrowse] = useState(false);
  const search = useEvidenceSearch(api, target, { text, type, page, browse });

  const isSearching = search.status !== 'idle';
  const items = isSearching ? search.items : suggestions.items;
  const total = isSearching ? search.total : suggestions.total;
  const isBusy = search.status === 'loading' || suggestions.status === 'loading';

  return {
    text,
    type,
    setText: (next) => {
      setTextState(next);
      setPage(0);
    },
    setType: (next) => {
      setTypeState(next);
      setPage(0);
      if (next === undefined && text.trim() === '') setBrowse(false);
    },
    showMore: () => {
      if (isSearching) setPage((current) => current + 1);
      else setBrowse(true);
    },
    isSearching,
    status: search.status,
    items,
    total,
    // The counts of a search ignore the type filter, so the chips stay stable while filtering.
    counts: search.status === 'ready' ? search.counts : suggestions.counts,
    canShowMore: !isBusy && search.status !== 'error' && items.length < total,
  };
};
