import type { RandomSource } from '../../../assignment/domain/ports';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import {
  PROJECT_DECLINE_SHIFT_K0,
  PROJECT_DECLINE_SHIFT_K1,
  type SamplePeriodPlan,
  type SamplePersonPlan,
} from '../sampleStories';
import { pickDecliningProject, projectKeysOf } from './pickDecliningProject';

/**
 * Story "gets worse in one project": the people with evidence of the chosen project in k0 get a
 * lower peer shift in k0 (and in k1 if they also have evidence of it there) and cite an issue of
 * it when they can. The project heatmap reads the real membership of the project, not these
 * plans, so this is not guaranteed by construction (verify on `david-dev`). Without a candidate
 * project the plans stay as they are.
 */
export const applyProjectDecline = (
  plans: readonly SamplePersonPlan[],
  evidenceByPeriod: readonly ReadonlyMap<string, readonly EvidenceCandidate[]>[],
  random: RandomSource,
): readonly SamplePersonPlan[] => {
  const latest = evidenceByPeriod[0];
  if (!latest) return plans;
  const project = pickDecliningProject(latest, plans.length, random);
  if (project === undefined) return plans;

  return plans.map((plan): SamplePersonPlan => {
    const inPeriod = (k: number): boolean =>
      plan.periods[k]?.present === true &&
      projectKeysOf(evidenceByPeriod[k]?.get(plan.accountId) ?? []).has(project);
    const worked = [inPeriod(0), inPeriod(1)];
    if (!worked[0]) return plan;
    return {
      ...plan,
      periods: plan.periods.map((period, k): SamplePeriodPlan => {
        if (k > 1 || !worked[k]) return period;
        return {
          ...period,
          peerShift:
            period.peerShift + (k === 0 ? PROJECT_DECLINE_SHIFT_K0 : PROJECT_DECLINE_SHIFT_K1),
          theme: 'HANDOVERS',
        };
      }),
      projectKeyByPeriod: [project, worked[1] ? project : undefined, undefined, undefined],
    };
  });
};
