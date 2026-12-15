import type { RandomSource } from '../../../assignment/domain/ports';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import { PROJECT_DECLINE_MAX_PERCENT, PROJECT_DECLINE_MIN_PEOPLE } from '../sampleStories';
import { projectKeyOf } from './projectKeyOf';

/** Project keys of the evidence of one person. */
export const projectKeysOf = (candidates: readonly EvidenceCandidate[]): ReadonlySet<string> =>
  new Set(candidates.flatMap((item) => projectKeyOf(item.externalId) ?? []));

/**
 * The project whose people get worse ratings in the latest period (D-07 point 15). It must have
 * evidence of at least `PROJECT_DECLINE_MIN_PEOPLE` people in k0 and not of more than
 * `PROJECT_DECLINE_MAX_PERCENT` percent of `peopleCount`, so there is something to compare it
 * with. One of the candidates at random; none, none (no error). Only keys of projects leave this
 * function, never a person.
 */
export const pickDecliningProject = (
  latestEvidence: ReadonlyMap<string, readonly EvidenceCandidate[]>,
  peopleCount: number,
  random: RandomSource,
): string | undefined => {
  const peopleByProject = new Map<string, number>();
  for (const candidates of latestEvidence.values()) {
    for (const key of projectKeysOf(candidates)) {
      peopleByProject.set(key, (peopleByProject.get(key) ?? 0) + 1);
    }
  }
  const candidates = [...peopleByProject]
    .filter(
      ([, people]) =>
        people >= PROJECT_DECLINE_MIN_PEOPLE &&
        people * 100 <= PROJECT_DECLINE_MAX_PERCENT * peopleCount,
    )
    .map(([key]) => key)
    .sort((left, right) => left.localeCompare(right));
  return candidates.length === 0 ? undefined : candidates[random.nextInt(candidates.length)];
};
