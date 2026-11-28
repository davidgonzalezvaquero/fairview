import type { AssessmentFormView, Rating } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';
import { createAnswerSaver, type SaveState } from '../use-cases/createAnswerSaver';

const AUTOSAVE_DELAY_MS = 800;

/** A comment can exist before a rating; it is only saved once a rating is chosen. */
export interface AnswerDraft {
  readonly rating?: Rating;
  readonly comment: string;
}

export interface AnswerDrafts {
  readonly draftFor: (questionId: string) => AnswerDraft;
  readonly update: (questionId: string, change: Partial<AnswerDraft>) => void;
  readonly flush: () => Promise<string | undefined>;
  readonly saveState: SaveState;
}

const EMPTY_DRAFT: AnswerDraft = { comment: '' };

export const useAnswerDrafts = (
  api: AssessmentApi,
  assessment: AssessmentFormView,
): AnswerDrafts => {
  const [drafts, setDrafts] = useState<Readonly<Record<string, AnswerDraft>>>(() =>
    Object.fromEntries(
      assessment.answers.map((answer) => [
        answer.questionId,
        { rating: answer.rating, comment: answer.comment ?? '' },
      ]),
    ),
  );
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [saver] = useState(() =>
    createAnswerSaver({
      save: (request) => api.saveAnswer(request),
      onState: setSaveState,
      delayMs: AUTOSAVE_DELAY_MS,
    }),
  );

  // Leaving the form through the side menu must not drop a debounced answer.
  useEffect(
    () => () => {
      void saver.flush();
    },
    [saver],
  );

  const draftFor = (questionId: string): AnswerDraft => drafts[questionId] ?? EMPTY_DRAFT;

  const update = (questionId: string, change: Partial<AnswerDraft>): void => {
    const next = { ...draftFor(questionId), ...change };
    setDrafts((current) => ({ ...current, [questionId]: next }));
    if (next.rating === undefined) return;
    saver.schedule({
      assignmentId: assessment.assignmentId,
      questionId,
      rating: next.rating,
      ...(next.comment.trim() ? { comment: next.comment } : {}),
    });
  };

  return { draftFor, update, flush: saver.flush, saveState };
};
