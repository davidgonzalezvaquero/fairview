import { useEffect, useRef, useState } from 'react';
import type { SourcedEvidenceType } from '@shared/types';
import type { EvidenceApi } from '../../../ports/EvidenceApi';
import {
  createEvidenceSearch,
  IDLE_SEARCH,
  type EvidenceSearch,
  type EvidenceSearchState,
  type SearchTarget,
} from './evidenceSearchController';

/** `api` must be referentially stable, otherwise the search restarts. */
export const useEvidenceSearch = (
  api: EvidenceApi,
  { reviewId, assignmentId, questionId }: SearchTarget,
  {
    text,
    type,
    page,
    browse,
  }: { text: string; type?: SourcedEvidenceType; page: number; browse?: boolean },
): EvidenceSearchState => {
  const [state, setState] = useState<EvidenceSearchState>(IDLE_SEARCH);
  const search = useRef<EvidenceSearch>();

  useEffect(() => {
    const created = createEvidenceSearch(api, setState);
    search.current = created;
    return () => created.dispose();
  }, [api]);

  useEffect(() => {
    search.current?.update({ reviewId, assignmentId, questionId }, { text, type, page, browse });
  }, [api, reviewId, assignmentId, questionId, text, type, page, browse]);

  return state;
};
