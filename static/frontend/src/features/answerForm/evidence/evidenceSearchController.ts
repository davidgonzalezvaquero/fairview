import type { EvidenceCounts, EvidenceSuggestionView, SourcedEvidenceType } from '@shared/types';
import type { EvidenceApi } from '../../../ports/EvidenceApi';

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_PAGE_SIZE = 10;

export interface SearchTarget {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
}

export interface SearchQuery {
  readonly text: string;
  readonly type?: SourcedEvidenceType;
  /** 0 is the first page; each next page is appended to the items. */
  readonly page: number;
  /** Lists everything (newest first) even with no text and no type: `Show more` of the suggestions. */
  readonly browse?: boolean;
}

export interface EvidenceSearchState {
  /** `idle` while there is no text and no type: the panel shows the Rovo suggestions. */
  readonly status: 'idle' | 'loading' | 'ready' | 'error';
  readonly items: readonly EvidenceSuggestionView[];
  readonly total: number;
  readonly counts: EvidenceCounts;
}

export const IDLE_SEARCH: EvidenceSearchState = {
  status: 'idle',
  items: [],
  total: 0,
  counts: {},
};

export interface EvidenceSearch {
  update(target: SearchTarget, query: SearchQuery): void;
  dispose(): void;
}

/**
 * Debounced search with a "latest request wins" rule: a late response of an older text,
 * type or question never replaces a newer one. Framework-free so it can be tested without
 * a renderer; `useEvidenceSearch` only connects it to React.
 */
export const createEvidenceSearch = (
  api: Pick<EvidenceApi, 'searchEvidence'>,
  emit: (state: EvidenceSearchState) => void,
): EvidenceSearch => {
  let latest = 0;
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let currentKey: string | undefined;
  let currentPage = 0;
  let state: EvidenceSearchState = IDLE_SEARCH;

  const publish = (next: EvidenceSearchState): void => {
    state = next;
    if (!disposed) emit(next);
  };

  const cancelPending = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    latest += 1;
  };

  return {
    update(target, { text, type, page, browse = false }) {
      const trimmed = text.trim();
      if (trimmed === '' && type === undefined && !browse) {
        cancelPending();
        currentKey = undefined;
        currentPage = 0;
        if (state !== IDLE_SEARCH) publish(IDLE_SEARCH);
        return;
      }

      const key = [target.reviewId, target.assignmentId, target.questionId, trimmed, type, browse].join('|');
      const sameSearch = key === currentKey;
      if (sameSearch && page === currentPage) return;

      cancelPending();
      const requestId = latest;
      const appending = sameSearch && page > 0;
      const kept = appending ? state.items : [];
      currentKey = key;
      currentPage = page;
      publish({
        status: 'loading',
        items: kept,
        total: appending ? state.total : 0,
        counts: appending ? state.counts : {},
      });

      timer = setTimeout(
        () => {
          timer = undefined;
          api
            .searchEvidence({
              ...target,
              text: trimmed,
              types: type === undefined ? undefined : [type],
              offset: page * SEARCH_PAGE_SIZE,
            })
            .then((result) => {
              if (requestId !== latest) return;
              publish(
                result.ok
                  ? {
                      status: 'ready',
                      items: [...kept, ...result.value.items],
                      total: result.value.total,
                      counts: result.value.counts,
                    }
                  : { ...IDLE_SEARCH, status: 'error' },
              );
            })
            .catch(() => {
              if (requestId === latest) publish({ ...IDLE_SEARCH, status: 'error' });
            });
        },
        appending ? 0 : SEARCH_DEBOUNCE_MS,
      );
    },

    dispose() {
      disposed = true;
      cancelPending();
    },
  };
};
