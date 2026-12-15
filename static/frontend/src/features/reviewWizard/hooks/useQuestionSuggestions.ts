import type {
  QuestionSuggestion,
  QuestionSuggestionCount,
  ReviewQuestionInput,
  SuggestQuestionsRequest,
} from '@shared/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export const DEFAULT_BRIEF =
  'We want to measure how people deliver on what they commit to, how they work with other teams and how they help newer teammates.';
export const COUNT_OPTIONS: readonly QuestionSuggestionCount[] = [5, 8, 10];
export const MAX_CHANGES = 5;
const MAX_KEEP = 30;
/** Same limit as the backend: a longer title would fail the whole request. */
const MAX_KEEP_TITLE = 500;

type Status = 'idle' | 'loading' | 'error';

export interface QuestionSuggestionsState {
  readonly brief: string;
  readonly count: QuestionSuggestionCount;
  readonly changes: readonly string[];
  readonly draftChange: string;
  readonly suggestions: readonly QuestionSuggestion[];
  readonly selectedTitles: ReadonlySet<string>;
  readonly status: Status;
  readonly hasGenerated: boolean;
  readonly isReplaceOpen: boolean;
  readonly setBrief: (value: string) => void;
  readonly setCount: (value: QuestionSuggestionCount) => void;
  readonly setDraftChange: (value: string) => void;
  readonly toggle: (title: string) => void;
  readonly generate: () => void;
  readonly sendChange: () => void;
  readonly retry: () => void;
  readonly addSelected: () => void;
  readonly openReplace: () => void;
  readonly closeReplace: () => void;
  readonly confirmReplace: () => void;
}

const toInput = (suggestion: QuestionSuggestion): ReviewQuestionInput => ({
  title: suggestion.title,
  helpText: suggestion.helpText,
  competency: suggestion.competency,
});

/** All state of the Rovo modal; closing it unmounts and discards everything (P-2). The backend decides what a valid suggestion is. */
export const useQuestionSuggestions = (
  api: FairviewApi,
  formQuestions: readonly ReviewQuestionInput[],
  onAdd: (questions: readonly ReviewQuestionInput[]) => void,
  onReplace: (questions: readonly ReviewQuestionInput[]) => void,
): QuestionSuggestionsState => {
  const [brief, setBrief] = useState(DEFAULT_BRIEF);
  const [count, setCount] = useState<QuestionSuggestionCount>(8);
  const [changes, setChanges] = useState<readonly string[]>([]);
  const [draftChange, setDraftChange] = useState('');
  const [suggestions, setSuggestions] = useState<readonly QuestionSuggestion[]>([]);
  const [selectedTitles, setSelectedTitles] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState<Status>('idle');
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const pending = useRef<readonly string[]>([]);
  const requestId = useRef(0);

  // Leaving the step mid-request: the late answer is ignored like a stale one.
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  const run = useCallback(
    async (nextChanges: readonly string[]): Promise<void> => {
      const id = ++requestId.current;
      pending.current = nextChanges;
      setStatus('loading');
      const kept = suggestions.filter((item) => selectedTitles.has(item.title));
      const keep = [
        ...new Set([...kept.map((item) => item.title), ...formQuestions.map((q) => q.title)]),
      ]
        .filter((title) => title.trim() !== '' && title.length <= MAX_KEEP_TITLE)
        .slice(0, MAX_KEEP);
      const request: SuggestQuestionsRequest = { brief, changes: nextChanges, keep, count };
      try {
        const result = await api.suggestQuestions(request);
        if (id !== requestId.current) return;
        if (!result.ok) {
          setStatus('error');
          return;
        }
        const keptTitles = new Set(kept.map((item) => item.title));
        const fresh = result.value.filter((item) => !keptTitles.has(item.title));
        setSuggestions([...kept, ...fresh]);
        setChanges(nextChanges);
        setDraftChange('');
        setHasGenerated(true);
        setStatus('idle');
      } catch {
        if (id === requestId.current) setStatus('error');
      }
    },
    [api, brief, count, formQuestions, selectedTitles, suggestions],
  );

  const toggle = useCallback((title: string) => {
    setSelectedTitles((current) => {
      const next = new Set(current);
      if (!next.delete(title)) next.add(title);
      return next;
    });
  }, []);

  const chosen = (): readonly ReviewQuestionInput[] =>
    suggestions.filter((item) => selectedTitles.has(item.title)).map(toInput);

  return {
    brief,
    count,
    changes,
    draftChange,
    suggestions,
    selectedTitles,
    status,
    hasGenerated,
    isReplaceOpen,
    setBrief,
    setCount,
    setDraftChange,
    toggle,
    generate: () => void run([]),
    sendChange: () => {
      const text = draftChange.trim();
      if (text !== '' && changes.length < MAX_CHANGES) void run([...changes, text]);
    },
    retry: () => void run(pending.current),
    // Confirming closes the modal; the selection is cleared so a second click during its exit
    // animation can neither add the questions twice nor replace the list with nothing.
    addSelected: () => {
      const questions = chosen();
      if (questions.length === 0) return;
      onAdd(questions);
      setSelectedTitles(new Set());
    },
    openReplace: () => setIsReplaceOpen(true),
    closeReplace: () => setIsReplaceOpen(false),
    confirmReplace: () => {
      const questions = chosen();
      if (questions.length === 0) return;
      onReplace(questions);
      setSelectedTitles(new Set());
    },
  };
};
