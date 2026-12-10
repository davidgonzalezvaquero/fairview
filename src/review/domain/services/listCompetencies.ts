import { collapseCompetency, competencyKey } from '../../../shared/competency';
import type { ListCompetenciesResponse } from '../../../shared/types';
import { QUESTION_TEMPLATE } from '../entities';
import type { CompetencyRepository } from '../ports';

export interface ListCompetenciesDependencies {
  readonly competencies: CompetencyRepository;
}

/**
 * Suggestions for the wizard (D-09): the template competencies in template order, then the
 * others already stored, alphabetically. One entry per normalized key; the template spelling
 * wins over a stored one.
 */
export const listCompetencies = async (
  dependencies: ListCompetenciesDependencies,
): Promise<ListCompetenciesResponse> => {
  const seen = new Set<string>();
  const result: string[] = [];
  const add = (name: string): void => {
    const display = collapseCompetency(name);
    const key = competencyKey(display);
    if (key.length === 0 || seen.has(key)) return;
    seen.add(key);
    result.push(display);
  };

  for (const question of QUESTION_TEMPLATE) add(question.competency);
  const stored = await dependencies.competencies.listUsedCompetencies();
  // Same key: the plain code point order decides, so the spelling that wins is stable.
  const others = stored
    .map(collapseCompetency)
    .sort(
      (left, right) =>
        competencyKey(left).localeCompare(competencyKey(right)) ||
        (left < right ? -1 : left > right ? 1 : 0),
    );
  for (const name of others) add(name);
  return result;
};
