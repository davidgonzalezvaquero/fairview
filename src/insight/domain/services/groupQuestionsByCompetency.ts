import { collapseCompetency, competencyKey } from '../../../shared/competency';
import type { Question } from '../entities';

export interface CompetencyGroup {
  /** Normalized competency key. */
  readonly key: string;
  /** Display name of the first question (by order) that uses the key. */
  readonly competency: string;
  readonly questionIds: ReadonlySet<string>;
}

/** Groups the questions of a review by competency (D-09), ordered by their first question. */
export const groupQuestionsByCompetency = (
  questions: readonly Question[],
): readonly CompetencyGroup[] => {
  const groups = new Map<string, { competency: string; questionIds: Set<string> }>();
  for (const question of [...questions].sort((left, right) => left.order - right.order)) {
    const key = competencyKey(question.competency);
    const group = groups.get(key);
    if (group) group.questionIds.add(question.id);
    else
      groups.set(key, {
        competency: collapseCompetency(question.competency),
        questionIds: new Set([question.id]),
      });
  }
  return [...groups].map(([key, group]) => ({ key, ...group }));
};
