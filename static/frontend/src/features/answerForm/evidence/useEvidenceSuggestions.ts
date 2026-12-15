import type {
  EvidenceCounts,
  EvidenceSuggestionView,
  SuggestEvidenceRequest,
} from '@shared/types';
import { useEffect, useState } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';

export interface EvidenceSuggestionsState {
  readonly status: 'loading' | 'ready' | 'error';
  readonly items: readonly EvidenceSuggestionView[];
  /** False until the backend says the LLM chose the items. */
  readonly selectedByRovo: boolean;
  /** Items of the whole collection, and per type, to offer the type filters. */
  readonly total: number;
  readonly counts: EvidenceCounts;
}

const EMPTY = { items: [], selectedByRovo: false, total: 0, counts: {} };
const LOADING: EvidenceSuggestionsState = { status: 'loading', ...EMPTY };
const FAILED: EvidenceSuggestionsState = { status: 'error', ...EMPTY };

/** `api` must be referentially stable, otherwise suggestions are requested again. */
export const useEvidenceSuggestions = (
  api: EvidenceApi,
  { reviewId, assignmentId, questionId }: SuggestEvidenceRequest,
): EvidenceSuggestionsState => {
  const [state, setState] = useState<EvidenceSuggestionsState>(LOADING);

  useEffect(() => {
    let active = true;
    setState(LOADING);
    api
      .suggestEvidence({ reviewId, assignmentId, questionId })
      .then((result) => {
        if (active) setState(result.ok ? { status: 'ready', ...result.value } : FAILED);
      })
      .catch(() => {
        if (active) setState(FAILED);
      });
    return () => {
      active = false;
    };
  }, [api, reviewId, assignmentId, questionId]);

  return state;
};
