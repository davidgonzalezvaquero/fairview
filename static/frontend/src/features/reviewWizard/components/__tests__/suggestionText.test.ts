import type { QuestionSuggestion } from '@shared/types';
import { questionsCount, summaryLine } from '../suggestionText';

const suggestions = (fresh: number, existing: number): readonly QuestionSuggestion[] => [
  ...Array.from({ length: fresh }, (_, index) => ({
    title: `New ${index}`,
    helpText: '',
    competency: `New ${index}`,
    isNewCompetency: true,
  })),
  ...Array.from({ length: existing }, (_, index) => ({
    title: `Old ${index}`,
    helpText: '',
    competency: `Old ${index}`,
    isNewCompetency: false,
  })),
];

describe('summaryLine', () => {
  it('uses the plural for several suggestions, existing and new competencies', () => {
    expect(summaryLine(suggestions(2, 3))).toBe(
      '5 suggestions. 3 use competencies you already have; 2 are new.',
    );
  });

  it('uses the singular when there is exactly one of each count', () => {
    expect(summaryLine(suggestions(1, 1))).toBe(
      '2 suggestions. 1 uses a competency you already have; 1 is new.',
    );
  });

  it('uses the singular for a single suggestion', () => {
    expect(summaryLine(suggestions(1, 0))).toBe(
      '1 suggestion. 0 use competencies you already have; 1 is new.',
    );
    expect(summaryLine(suggestions(0, 1))).toBe(
      '1 suggestion. 1 uses a competency you already have; 0 are new.',
    );
  });

  it('handles an empty list', () => {
    expect(summaryLine([])).toBe('0 suggestions. 0 use competencies you already have; 0 are new.');
  });
});

describe('questionsCount', () => {
  it.each([
    [0, '0 questions'],
    [1, '1 question'],
    [2, '2 questions'],
    [30, '30 questions'],
  ])('writes %i as "%s"', (count, text) => {
    expect(questionsCount(count)).toBe(text);
  });
});
