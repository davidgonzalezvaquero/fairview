import type { AssessmentFormView, Rating } from '@shared/types';
import { useEffect, useState } from 'react';
import type { AssessmentApi } from '../../../ports/AssessmentApi';
import { renameEvidence } from '../evidence/matchEvidence';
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

const changeEvidence = (
  drafts: Drafts,
  questionId: string,
  change: (evidence: AnswerDraft['evidence']) => AnswerDraft['evidence'],
): Drafts => {
  const draft = drafts[questionId];
  if (!draft) return drafts;
  return { ...drafts, [questionId]: { ...draft, evidence: change(draft.evidence) } };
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
      maxNewPerSave: assessment.maxNewEvidencePerSave,
      savedUrls: new Map(
        assessment.answers.map((answer) => [
          answer.questionId,
          (answer.evidence ?? []).map((item) => item.url),
        ]),
      ),
      onRejected: (questionId, urls) =>
        setDrafts((current) =>
          changeEvidence(current, questionId, (evidence) =>
            evidence.filter((item) => !urls.includes(item.url)),
          ),
        ),
      onRenamed: (questionId, renames) =>
        setDrafts((current) =>
          changeEvidence(current, questionId, (evidence) => renameEvidence(evidence, renames)),
        ),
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
