import type { ReviewDetailView, ReviewQuestionInput } from '@shared/types';
import { useCallback, useRef, useState } from 'react';
import { newReviewTemplate, type ReviewFormState } from '../../../types/reviewWizard';

type TextFieldKey = 'name' | 'periodFrom' | 'periodTo' | 'windowOpens' | 'windowCloses';

const fromDetail = (detail: ReviewDetailView): ReviewFormState => ({
  id: detail.id,
  name: detail.name,
  periodFrom: detail.periodFrom,
  periodTo: detail.periodTo,
  windowOpens: detail.windowOpens,
  windowCloses: detail.windowCloses,
  teamIds: detail.teamIds,
  questions: detail.questions.map((question) => ({
    id: question.id,
    title: question.title,
    helpText: question.helpText,
    competency: question.competency,
  })),
});

export interface ReviewWizardState {
  readonly form: ReviewFormState;
  readonly setField: (field: TextFieldKey, value: string) => void;
  readonly toggleTeam: (teamId: string) => void;
  readonly setQuestion: (index: number, patch: Partial<ReviewQuestionInput>) => void;
  /** Stable React keys, one per question, kept in step with `form.questions`. */
  readonly questionKeys: readonly string[];
  readonly addQuestion: () => void;
  readonly addQuestions: (questions: readonly ReviewQuestionInput[]) => void;
  readonly replaceQuestions: (questions: readonly ReviewQuestionInput[]) => void;
  readonly removeQuestion: (index: number) => void;
  readonly moveQuestion: (index: number, delta: -1 | 1) => void;
}

/** Local form state only. Every rule is validated by the backend on save. */
export const useReviewWizard = (detail: ReviewDetailView | undefined): ReviewWizardState => {
  const [form, setForm] = useState<ReviewFormState>(() =>
    detail ? fromDetail(detail) : newReviewTemplate(new Date()),
  );

  const nextKey = useRef(0);
  const newKeys = useCallback(
    (count: number): string[] =>
      Array.from({ length: count }, () => `question-${nextKey.current++}`),
    [],
  );
  const [questionKeys, setQuestionKeys] = useState<readonly string[]>(() =>
    newKeys(form.questions.length),
  );

  const setField = useCallback((field: TextFieldKey, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  }, []);

  const toggleTeam = useCallback((teamId: string) => {
    setForm((current) => ({
      ...current,
      teamIds: current.teamIds.includes(teamId)
        ? current.teamIds.filter((id) => id !== teamId)
        : [...current.teamIds, teamId],
    }));
  }, []);

  const setQuestion = useCallback((index: number, patch: Partial<ReviewQuestionInput>) => {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, position) =>
        position === index ? { ...question, ...patch } : question,
      ),
    }));
  }, []);

  const addQuestion = useCallback(() => {
    setForm((current) => ({
      ...current,
      questions: [...current.questions, { title: '', competency: '' }],
    }));
    setQuestionKeys((current) => [...current, ...newKeys(1)]);
  }, [newKeys]);

  const addQuestions = useCallback(
    (questions: readonly ReviewQuestionInput[]) => {
      setForm((current) => ({ ...current, questions: [...current.questions, ...questions] }));
      setQuestionKeys((current) => [...current, ...newKeys(questions.length)]);
    },
    [newKeys],
  );

  const replaceQuestions = useCallback(
    (questions: readonly ReviewQuestionInput[]) => {
      setForm((current) => ({ ...current, questions }));
      setQuestionKeys(newKeys(questions.length));
    },
    [newKeys],
  );

  const removeQuestion = useCallback((index: number) => {
    setForm((current) => ({
      ...current,
      questions: current.questions.filter((_, position) => position !== index),
    }));
    setQuestionKeys((current) => current.filter((_, position) => position !== index));
  }, []);

  const moveQuestion = useCallback((index: number, delta: -1 | 1) => {
    setQuestionKeys((current) => {
      const source = current[index];
      const destination = current[index + delta];
      if (source === undefined || destination === undefined) return current;
      const keys = [...current];
      keys[index] = destination;
      keys[index + delta] = source;
      return keys;
    });
    setForm((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.questions.length) return current;
      const questions = [...current.questions];
      const source = questions[index];
      const destination = questions[target];
      if (!source || !destination) return current;
      questions[index] = destination;
      questions[target] = source;
      return { ...current, questions };
    });
  }, []);

  return {
    form,
    setField,
    toggleTeam,
    setQuestion,
    questionKeys,
    addQuestion,
    addQuestions,
    replaceQuestions,
    removeQuestion,
    moveQuestion,
  };
};
