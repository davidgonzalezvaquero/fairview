import type { AssessmentFormView, Rating } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';
import type { SelectedEvidence } from '../evidence/types';
import { createAnswerSaver, type SaveState } from '../use-cases/createAnswerSaver';

const AUTOSAVE_DELAY_MS = 800;

/** Comment and evidence can exist before a rating; they are only saved once it is chosen. */
export interface AnswerDraft {
  readonly rating?: Rating;
  readonly comment: string;
  readonly evidence: readonly SelectedEvidence[];
}

export interface AnswerDrafts {
  readonly draftFor: (questionId: string) => AnswerDraft;
  readonly update: (questionId: string, change: Partial<AnswerDraft>) => void;
  readonly flush: () => Promise<string | undefined>;
  readonly saveState: SaveState;
}

const EMPTY_DRAFT: AnswerDraft = { comment: '', evidence: [] };

type Drafts = Readonly<Record<string, AnswerDraft>>;

const initialDrafts = (assessment: AssessmentFormView): Drafts =>
  Object.fromEntries(
    assessment.answers.map((answer) => [
      answer.questionId,
      {
        rating: answer.rating,
        comment: answer.comment ?? '',
        evidence: answer.evidence ?? [],
      },
    ]),
  );

const dropEvidence = (drafts: Drafts, questionId: string, urls: readonly string[]): Drafts => {
  const draft = drafts[questionId];
  if (!draft) return drafts;
  const evidence = draft.evidence.filter((item) => !urls.includes(item.url));
  return { ...drafts, [questionId]: { ...draft, evidence } };
};

export const useAnswerDrafts = (
  api: AssessmentApi,
  assessment: AssessmentFormView,
): AnswerDrafts => {
  const [drafts, setDrafts] = useState(() => initialDrafts(assessment));
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [saver] = useState(() =>
    createAnswerSaver({
      save: (request) => api.saveAnswer(request),
      onState: setSaveState,
      delayMs: AUTOSAVE_DELAY_MS,
      savedUrls: new Map(
        assessment.answers.map((answer) => [
          answer.questionId,
          (answer.evidence ?? []).map((item) => item.url),
        ]),
      ),
      onRejected: (questionId, urls) =>
        setDrafts((current) => dropEvidence(current, questionId, urls)),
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
      evidence: next.evidence.map(({ url, suggestedByRovo }) => ({ url, suggestedByRovo })),
    });
  };

  return { draftFor, update, flush: saver.flush, saveState };
};
