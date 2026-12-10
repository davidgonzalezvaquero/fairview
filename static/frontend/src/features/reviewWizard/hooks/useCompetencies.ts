import { collapseCompetency, competencyKey } from '@shared/competency';
import type { ReviewQuestionInput } from '@shared/types';
import { useEffect, useMemo, useState } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';

export interface CompetenciesState {
  /** Fetched suggestions plus the competencies already used in the form. */
  readonly options: readonly string[];
  readonly isLoading: boolean;
}

/** Same key as the backend (`@shared/competency`): keeps the first spelling. */
const mergeCompetencies = (
  fetched: readonly string[],
  questions: readonly ReviewQuestionInput[],
): readonly string[] => {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const name of [...fetched, ...questions.map((question) => question.competency)]) {
    const key = competencyKey(name);
    if (key === '' || seen.has(key)) continue;
    seen.add(key);
    merged.push(collapseCompetency(name));
  }
  return merged;
};

/** A failed load leaves the list empty: the select still lets HR type a new competency. */
export const useCompetencies = (
  api: FairviewApi,
  questions: readonly ReviewQuestionInput[],
): CompetenciesState => {
  const [fetched, setFetched] = useState<readonly string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .listCompetencies()
      .then((result) => {
        if (!active) return;
        if (result.ok) setFetched(result.value);
        else console.error('Unable to load competencies', result.error.code);
        setIsLoading(false);
      })
      .catch(() => {
        console.error('Unable to load competencies');
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  const options = useMemo(() => mergeCompetencies(fetched, questions), [fetched, questions]);
  return { options, isLoading };
};
