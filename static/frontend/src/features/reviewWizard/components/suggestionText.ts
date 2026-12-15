import type { QuestionSuggestion } from '@shared/types';

/** Counts come with the suggestions (`isNewCompetency` is computed by the backend). */
export const summaryLine = (suggestions: readonly QuestionSuggestion[]): string => {
  const total = suggestions.length;
  const fresh = suggestions.filter((item) => item.isNewCompetency).length;
  const existing = total - fresh;
  const first = total === 1 ? '1 suggestion.' : `${total} suggestions.`;
  const second =
    existing === 1
      ? '1 uses a competency you already have'
      : `${existing} use competencies you already have`;
  const third = fresh === 1 ? '1 is new' : `${fresh} are new`;
  return `${first} ${second}; ${third}.`;
};

export const questionsCount = (count: number): string =>
  count === 1 ? '1 question' : `${count} questions`;
