import type { ReviewDetailView, ReviewQuestionInput } from '@shared/types';
import { useCallback, useState } from 'react';
import {
  NEW_REVIEW_TEMPLATE,
  type ReviewFormState,
} from '../../../types/reviewWizard';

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
  readonly addQuestion: () => void;
  readonly removeQuestion: (index: number) => void;
  readonly moveQuestion: (index: number, delta: -1 | 1) => void;
}

/** Local form state only. Every rule is validated by the backend on save. */
export const useReviewWizard = (detail: ReviewDetailView | undefined): ReviewWizardState => {
  const [form, setForm] = useState<ReviewFormState>(() =>
    detail ? fromDetail(detail) : NEW_REVIEW_TEMPLATE,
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
  }, []);

  const removeQuestion = useCallback((index: number) => {
    setForm((current) => ({
      ...current,
      questions: current.questions.filter((_, position) => position !== index),
    }));
  }, []);

  const moveQuestion = useCallback((index: number, delta: -1 | 1) => {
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

  return { form, setField, toggleTeam, setQuestion, addQuestion, removeQuestion, moveQuestion };
};
