import type { EvidenceSuggestionView, SuggestEvidenceRequest } from '@shared/types';
import { useEffect, useState } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';

export interface EvidenceSuggestionsState {
  readonly status: 'loading' | 'ready' | 'error';
  readonly items: readonly EvidenceSuggestionView[];
}

const LOADING: EvidenceSuggestionsState = { status: 'loading', items: [] };
const FAILED: EvidenceSuggestionsState = { status: 'error', items: [] };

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
        if (active) setState(result.ok ? { status: 'ready', items: result.value.items } : FAILED);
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
